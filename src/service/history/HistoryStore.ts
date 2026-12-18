import type ReadingStatusEnum from '@/enum/ReadingStatusEnum';
import type MeterStateInterface from '@/model/reading/MeterStateInterface';
import type ReadingInterface from '@/model/reading/ReadingInterface';
import type RegisterResultInterface from '@/model/reading/RegisterResultInterface';
import {mkdirSync} from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';

interface ReadingRowInterface {
    alignment: string | null;
    durationMs: number;
    error: string | null;
    errorValues: string;
    id: number;
    image: string | null;
    meterId: string;
    regions: string;
    registers: string;
    status: string;
    time: string;
}

/** Readings, the last accepted value per register and small key/value data in SQLite (built into Node.js). */
export default class HistoryStore {
    protected readonly database: DatabaseSync;

    constructor(directory: string) {
        mkdirSync(directory, {recursive: true});
        this.database = new DatabaseSync(path.join(directory, 'meter-reader.sqlite'));
        this.database.exec(`
            PRAGMA journal_mode = WAL;
            CREATE TABLE IF NOT EXISTS reading (
                id           INTEGER PRIMARY KEY AUTOINCREMENT,
                meter_id     TEXT    NOT NULL,
                time         TEXT    NOT NULL,
                status       TEXT    NOT NULL,
                error        TEXT,
                error_values TEXT    NOT NULL DEFAULT '{}',
                regions      TEXT    NOT NULL DEFAULT '[]',
                registers    TEXT    NOT NULL DEFAULT '[]',
                alignment    TEXT,
                duration_ms  INTEGER NOT NULL DEFAULT 0,
                image        TEXT
            );
            CREATE INDEX IF NOT EXISTS ix_reading_meter_time ON reading (meter_id, time);
            CREATE TABLE IF NOT EXISTS register_state (
                meter_id      TEXT    NOT NULL,
                register_id   TEXT    NOT NULL,
                value         REAL    NOT NULL,
                time          TEXT    NOT NULL,
                rejections    INTEGER NOT NULL DEFAULT 0,
                rejected_text TEXT,
                PRIMARY KEY (meter_id, register_id)
            );
            CREATE TABLE IF NOT EXISTS store (
                key   TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
        `);
    }

    add(reading: Omit<ReadingInterface, 'id'>): ReadingInterface {
        const result = this.database.prepare(`
            INSERT INTO reading (meter_id, time, status, error, error_values, regions, registers, alignment, duration_ms, image)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            reading.meterId,
            reading.time,
            reading.status,
            reading.error,
            JSON.stringify(reading.errorValues),
            JSON.stringify(reading.regions),
            JSON.stringify(reading.registers),
            reading.alignment === null ? null : JSON.stringify(reading.alignment),
            Math.round(reading.durationMs),
            reading.image,
        );

        return {...reading, id: Number(result.lastInsertRowid)};
    }

    close(): void {
        this.database.close();
    }

    deleteMeter(meterId: string): void {
        this.database.prepare('DELETE FROM reading WHERE meter_id = ?').run(meterId);
        this.database.prepare('DELETE FROM register_state WHERE meter_id = ?').run(meterId);
    }

    /** Forgets the last value of a register; its results stay in the readings. */
    deleteRegister(meterId: string, registerId: string): void {
        this.database.prepare('DELETE FROM register_state WHERE meter_id = ? AND register_id = ?').run(meterId, registerId);
    }

    /**
     * Removes single readings of a meter and returns the image names they had. A last value that came from one of them
     * falls back to the newest accepted value left; nothing is sent anywhere.
     */
    deleteReadings(meterId: string, ids: number[]): string[] {
        const placeholders = ids.map(() => '?').join(', ');
        const rows         = ids.length === 0 ? [] : this.database.prepare(`SELECT time, image FROM reading WHERE meter_id = ? AND id IN (${placeholders})`).all(meterId, ...ids) as {image: string | null; time: string}[];
        if (rows.length === 0) {
            return [];
        }

        this.database.prepare(`DELETE FROM reading WHERE meter_id = ? AND id IN (${placeholders})`).run(meterId, ...ids);

        const times  = new Set(rows.map((row) => row.time));
        const states = this.database.prepare('SELECT register_id AS "registerId", time FROM register_state WHERE meter_id = ?').all(meterId) as {registerId: string; time: string}[];
        for (const state of states.filter((entry) => times.has(entry.time))) {
            const newest = this.database.prepare(`
                SELECT reading.time AS time, json_extract(entry.value, '$.value') AS value
                FROM reading, json_each(reading.registers) AS entry
                WHERE reading.meter_id = ?
                  AND json_extract(entry.value, '$.registerId') = ?
                  AND json_extract(entry.value, '$.value') IS NOT NULL
                  AND json_extract(entry.value, '$.status') IN ('ok', 'manual')
                ORDER BY reading.time DESC
                LIMIT 1
            `).get(meterId, state.registerId) as {time: string; value: number} | undefined;

            if (newest === undefined) {
                this.deleteRegister(meterId, state.registerId);
            }
            else {
                this.setState({meterId, registerId: state.registerId, rejectedText: null, rejections: 0, time: newest.time, value: newest.value});
            }
        }

        return rows.filter((row) => row.image !== null).map((row) => row.image as string);
    }

    /** Removes the readings of a meter older than the given time and returns the image names they had. */
    deleteOlderThan(meterId: string, time: string): string[] {
        const images = this.database.prepare('SELECT image FROM reading WHERE meter_id = ? AND time < ? AND image IS NOT NULL').all(meterId, time) as {image: string}[];
        this.database.prepare('DELETE FROM reading WHERE meter_id = ? AND time < ?').run(meterId, time);

        return images.map((row) => row.image);
    }

    getReading(meterId: string, id: number): ReadingInterface | null {
        const row = this.database.prepare(`${HistoryStore.SELECT} WHERE meter_id = ? AND id = ?`).get(meterId, id) as ReadingRowInterface | undefined;

        return row === undefined ? null : HistoryStore.toReading(row);
    }

    /** Number of readings of a meter. */
    countReadings(meterId: string): number {
        return (this.database.prepare('SELECT COUNT(*) AS count FROM reading WHERE meter_id = ?').get(meterId) as {count: number}).count;
    }

    /** The newest readings of a meter first; offset skips that many for paging. */
    getReadings(meterId: string, limit: number, status: ReadingStatusEnum | null = null, offset: number = 0): ReadingInterface[] {
        const rows = status === null
                     ? this.database.prepare(`${HistoryStore.SELECT} WHERE meter_id = ? ORDER BY id DESC LIMIT ? OFFSET ?`).all(meterId, limit, offset)
                     : this.database.prepare(`${HistoryStore.SELECT} WHERE meter_id = ? AND status = ? ORDER BY id DESC LIMIT ? OFFSET ?`).all(meterId, status, limit, offset);

        return (rows as unknown as ReadingRowInterface[]).map((row) => HistoryStore.toReading(row));
    }

    /**
     * Values of a register over time for charts: accepted and manual results since the given time. More than limit values
     * are thinned out evenly; the first and the last stay.
     */
    getSeries(meterId: string, registerId: string, since: string, limit: number = 1000): {time: string; value: number}[] {
        const rows = this.database.prepare(`
            SELECT reading.time AS time, json_extract(entry.value, '$.value') AS value
            FROM reading, json_each(reading.registers) AS entry
            WHERE reading.meter_id = ? AND reading.time >= ?
              AND json_extract(entry.value, '$.registerId') = ?
              AND json_extract(entry.value, '$.value') IS NOT NULL
              AND json_extract(entry.value, '$.status') IN ('ok', 'manual')
            ORDER BY reading.time
        `).all(meterId, since, registerId) as {time: string; value: number}[];

        const step = Math.max(1, (rows.length - 1) / Math.max(1, limit - 1));
        const kept = rows.length <= limit ? rows : Array.from({length: limit}, (_, index) => rows[Math.round(index * step)]);

        // plain objects: the rows of node:sqlite have no prototype and cannot go to a client component
        return kept.map((row) => ({time: row.time, value: row.value}));
    }

    getState(meterId: string, registerId: string): MeterStateInterface | null {
        const row = this.database.prepare(`
            SELECT meter_id AS "meterId", register_id AS "registerId", value, time, rejections, rejected_text AS "rejectedText"
            FROM register_state WHERE meter_id = ? AND register_id = ?
        `).get(meterId, registerId) as MeterStateInterface | undefined;

        return row === undefined ? null : {...row};
    }

    /** Image names of a meter beyond the newest ones to keep. */
    imagesBeyond(meterId: string, keep: number): string[] {
        const rows = this.database.prepare(`
            SELECT image FROM reading WHERE meter_id = ? AND image IS NOT NULL ORDER BY id DESC LIMIT -1 OFFSET ?
        `).all(meterId, keep) as {image: string}[];

        return rows.map((row) => row.image);
    }

    readValue<T>(key: string, defaultValue: T): T {
        const row = this.database.prepare('SELECT value FROM store WHERE key = ?').get(key) as {value: string} | undefined;
        if (row === undefined) {
            return defaultValue;
        }

        try {
            return JSON.parse(row.value) as T;
        }
        catch {
            return defaultValue;
        }
    }

    removeImageReference(image: string): void {
        this.database.prepare('UPDATE reading SET image = NULL WHERE image = ?').run(image);
    }

    protected static readonly SELECT = `
        SELECT id, meter_id AS "meterId", time, status, error, error_values AS "errorValues", regions, registers, alignment, duration_ms AS "durationMs", image
        FROM reading`;

    setState(state: MeterStateInterface): void {
        this.database.prepare(`
            INSERT INTO register_state (meter_id, register_id, value, time, rejections, rejected_text) VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT (meter_id, register_id) DO UPDATE
            SET value = excluded.value, time = excluded.time, rejections = excluded.rejections, rejected_text = excluded.rejected_text
        `).run(state.meterId, state.registerId, state.value, state.time, state.rejections, state.rejectedText);
    }

    protected static toReading(row: ReadingRowInterface): ReadingInterface {
        return {
            alignment:   row.alignment === null ? null : JSON.parse(row.alignment),
            durationMs:  row.durationMs,
            error:       row.error,
            errorValues: JSON.parse(row.errorValues) as Record<string, string>,
            id:          row.id,
            image:       row.image,
            meterId:     row.meterId,
            regions:     JSON.parse(row.regions),
            registers:   JSON.parse(row.registers) as RegisterResultInterface[],
            status:      row.status as ReadingStatusEnum,
            time:        row.time,
        };
    }

    writeValue(key: string, value: unknown): void {
        this.database.prepare(`
            INSERT INTO store (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value
        `).run(key, JSON.stringify(value));
    }
}
