import ReadingStatusEnum from '@/enum/ReadingStatusEnum';
import HistoryStore from '@/service/history/HistoryStore';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';

describe('HistoryStore', () => {
    let directory = '';

    beforeEach(() => {
        directory = mkdtempSync(path.join(tmpdir(), 'meter-reader-history-'));
    });

    afterEach(() => {
        rmSync(directory, {force: true, recursive: true});
    });

    it('turns readings and the last value of version 2 into results of the register "value"', () => {
        const old = new DatabaseSync(path.join(directory, 'meter-reader.sqlite'));
        old.exec(`
            CREATE TABLE reading (
                id INTEGER PRIMARY KEY AUTOINCREMENT, meter_id TEXT NOT NULL, time TEXT NOT NULL, status TEXT NOT NULL, value REAL,
                recognized REAL, text TEXT, rate REAL, error TEXT, error_values TEXT NOT NULL DEFAULT '{}', regions TEXT NOT NULL DEFAULT '[]',
                alignment TEXT, duration_ms INTEGER NOT NULL DEFAULT 0, image TEXT
            );
            CREATE TABLE meter_state (meter_id TEXT PRIMARY KEY, value REAL NOT NULL, time TEXT NOT NULL, rejections INTEGER NOT NULL DEFAULT 0, rejected_text TEXT);
            INSERT INTO reading (meter_id, time, status, value, recognized, text, rate, error, error_values)
            VALUES ('water', '2026-12-17T10:00:00.000Z', 'ok', 793.1, 793.1, '00793.100', 0.01, NULL, '{}'),
                   ('water', '2026-12-17T10:05:00.000Z', 'rejected', 793.1, 790, '00790.000', NULL, 'Value is lower than the previous one', '{"value":"00790.000"}');
            INSERT INTO meter_state VALUES ('water', 793.1, '2026-12-17T10:00:00.000Z', 1, '00790.000');
        `);
        old.close();

        const history  = new HistoryStore(directory);
        const readings = history.getReadings('water', 10);

        expect(readings[0]).toMatchObject({error: null, status: ReadingStatusEnum.REJECTED});
        expect(readings[0].registers).toEqual([{
            error:       'Value is lower than the previous one',
            errorValues: {value: '00790.000'},
            rate:        null,
            recognized:  790,
            registerId:  'value',
            status:      ReadingStatusEnum.REJECTED,
            text:        '00790.000',
            value:       793.1,
        }]);
        expect(history.getState('water', 'value')).toEqual({meterId: 'water', registerId: 'value', rejectedText: '00790.000', rejections: 1, time: '2026-12-17T10:00:00.000Z', value: 793.1});
        expect(history.getSeries('water', 'value', '2026-12-17T00:00:00.000Z')).toEqual([{time: '2026-12-17T10:00:00.000Z', value: 793.1}]);
        history.close();
    });

    it('keeps the series and the last value per register', () => {
        const history = new HistoryStore(directory);
        const result  = {error: null, errorValues: {}, rate: null, recognized: null, text: null};
        history.add({
            alignment:   null,
            durationMs:  10,
            error:       null,
            errorValues: {},
            image:       null,
            meterId:     'heating',
            regions:     [],
            registers:   [{...result, registerId: 'high', status: ReadingStatusEnum.OK, value: 100}, {...result, registerId: 'low', status: ReadingStatusEnum.REJECTED, value: 50}],
            status:      ReadingStatusEnum.REJECTED,
            time:        '2026-12-17T10:00:00.000Z',
        });
        history.setState({meterId: 'heating', registerId: 'high', rejectedText: null, rejections: 0, time: '2026-12-17T10:00:00.000Z', value: 100});

        expect(history.getSeries('heating', 'high', '2026-12-17T00:00:00.000Z')).toEqual([{time: '2026-12-17T10:00:00.000Z', value: 100}]);
        expect(history.getSeries('heating', 'low', '2026-12-17T00:00:00.000Z')).toEqual([]);
        expect(history.getState('heating', 'low')).toBeNull();
        history.deleteRegister('heating', 'high');
        expect(history.getState('heating', 'high')).toBeNull();
        history.close();
    });

    it('thins out long series and deletes old readings per meter', () => {
        const history = new HistoryStore(directory);
        const result  = {error: null, errorValues: {}, rate: null, recognized: null, text: null};
        const add     = (meterId: string, minute: number): void => {
            history.add({
                alignment:   null,
                durationMs:  10,
                error:       null,
                errorValues: {},
                image:       `${meterId}-${minute}`,
                meterId,
                regions:     [],
                registers:   [{...result, registerId: 'value', status: ReadingStatusEnum.OK, value: minute}],
                status:      ReadingStatusEnum.OK,
                time:        new Date(Date.UTC(2026, 11, 17, 10, minute)).toISOString(),
            });
        };
        for (let minute = 0; minute < 50; minute++) {
            add('water', minute);
        }
        add('gas', 0);

        const series = history.getSeries('water', 'value', '2026-12-17T00:00:00.000Z', 10);
        expect(series).toHaveLength(10);
        expect(series[0].value).toBe(0);
        expect(series[9].value).toBe(49);

        expect(history.deleteOlderThan('water', '2026-12-17T10:02:00.000Z')).toEqual(['water-0', 'water-1']);
        expect(history.getSeries('water', 'value', '2026-12-17T00:00:00.000Z')).toHaveLength(48);
        expect(history.getSeries('gas', 'value', '2026-12-17T00:00:00.000Z')).toHaveLength(1);
        history.close();
    });
});
