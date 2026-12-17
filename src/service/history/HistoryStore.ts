import type ReadingStatusEnum from '@/enum/ReadingStatusEnum';
import type MeterStateInterface from '@/model/reading/MeterStateInterface';
import type ReadingInterface from '@/model/reading/ReadingInterface';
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
    rate: number | null;
    recognized: number | null;
    regions: string;
    status: string;
    text: string | null;
    time: string;
    value: number | null;
}

/** Readings, the last accepted value per meter and small key/value data in SQLite (built into Node.js). */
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
                value        REAL,
                recognized   REAL,
                text         TEXT,
                rate         REAL,
                error        TEXT,
                error_values TEXT    NOT NULL DEFAULT '{}',
                regions      TEXT    NOT NULL DEFAULT '[]',
                alignment    TEXT,
                duration_ms  INTEGER NOT NULL DEFAULT 0,
                image        TEXT
            );
            CREATE INDEX IF NOT EXISTS ix_reading_meter_time ON reading (meter_id, time);
            CREATE TABLE IF NOT EXISTS meter_state (
                meter_id      TEXT PRIMARY KEY,
                value         REAL    NOT NULL,
                time          TEXT    NOT NULL,
                rejections    INTEGER NOT NULL DEFAULT 0,
                rejected_text TEXT
            );
            CREATE TABLE IF NOT EXISTS store (
                key   TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
        `);
    }

    add(reading: Omit<ReadingInterface, 'id'>): ReadingInterface {
        const result = this.database.prepare(`
            INSERT INTO reading (meter_id, time, status, value, recognized, text, rate, error, error_values, regions, alignment, duration_ms, image)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            reading.meterId,
            reading.time,
            reading.status,
            reading.value,
            reading.recognized,
            reading.text,
            reading.rate,
            reading.error,
            JSON.stringify(reading.errorValues),
            JSON.stringify(reading.regions),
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
        this.database.prepare('DELETE FROM meter_state WHERE meter_id = ?').run(meterId);
    }

    /** Removes readings older than the given time and returns the image names they had. */
    deleteOlderThan(time: string): string[] {
        const images = this.database.prepare('SELECT image FROM reading WHERE time < ? AND image IS NOT NULL').all(time) as {image: string}[];
        this.database.prepare('DELETE FROM reading WHERE time < ?').run(time);

        return images.map((row) => row.image);
    }

    getReading(meterId: string, id: number): ReadingInterface | null {
        const row = this.database.prepare(`${HistoryStore.SELECT} WHERE meter_id = ? AND id = ?`).get(meterId, id) as ReadingRowInterface | undefined;

        return row === undefined ? null : HistoryStore.toReading(row);
    }

    getReadings(meterId: string, limit: number, status: ReadingStatusEnum | null = null): ReadingInterface[] {
        const rows = status === null
                     ? this.database.prepare(`${HistoryStore.SELECT} WHERE meter_id = ? ORDER BY id DESC LIMIT ?`).all(meterId, limit)
                     : this.database.prepare(`${HistoryStore.SELECT} WHERE meter_id = ? AND status = ? ORDER BY id DESC LIMIT ?`).all(meterId, status, limit);

        return (rows as unknown as ReadingRowInterface[]).map((row) => HistoryStore.toReading(row));
    }

    /** Values over time for charts: accepted and manual readings since the given time. */
    getSeries(meterId: string, since: string): {time: string; value: number}[] {
        return this.database.prepare(`
            SELECT time, value FROM reading
            WHERE meter_id = ? AND time >= ? AND value IS NOT NULL AND status IN ('ok', 'manual')
            ORDER BY time
        `).all(meterId, since) as {time: string; value: number}[];
    }

    getState(meterId: string): MeterStateInterface | null {
        const row = this.database.prepare(`
            SELECT meter_id AS "meterId", value, time, rejections, rejected_text AS "rejectedText"
            FROM meter_state WHERE meter_id = ?
        `).get(meterId) as MeterStateInterface | undefined;

        return row ?? null;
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
        SELECT id, meter_id AS "meterId", time, status, value, recognized, text, rate, error, error_values AS "errorValues",
               regions, alignment, duration_ms AS "durationMs", image
        FROM reading`;

    setState(state: MeterStateInterface): void {
        this.database.prepare(`
            INSERT INTO meter_state (meter_id, value, time, rejections, rejected_text) VALUES (?, ?, ?, ?, ?)
            ON CONFLICT (meter_id) DO UPDATE SET value = excluded.value, time = excluded.time, rejections = excluded.rejections, rejected_text = excluded.rejected_text
        `).run(state.meterId, state.value, state.time, state.rejections, state.rejectedText);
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
            rate:        row.rate,
            recognized:  row.recognized,
            regions:     JSON.parse(row.regions),
            status:      row.status as ReadingStatusEnum,
            text:        row.text,
            time:        row.time,
            value:       row.value,
        };
    }

    writeValue(key: string, value: unknown): void {
        this.database.prepare(`
            INSERT INTO store (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value
        `).run(key, JSON.stringify(value));
    }
}
