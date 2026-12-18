import ReadingStatusEnum from '@/enum/ReadingStatusEnum';
import HistoryStore from '@/service/history/HistoryStore';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';

describe('HistoryStore', () => {
    let directory = '';

    beforeEach(() => {
        directory = mkdtempSync(path.join(tmpdir(), 'meter-reader-history-'));
    });

    afterEach(() => {
        rmSync(directory, {force: true, recursive: true});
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

    it('deletes single readings and falls back to the newest accepted value left', () => {
        const history = new HistoryStore(directory);
        const result  = {error: null, errorValues: {}, rate: null, recognized: null, text: null};
        const add     = (minute: number, value: number, status: ReadingStatusEnum): number => history.add({
            alignment:   null,
            durationMs:  10,
            error:       null,
            errorValues: {},
            image:       `water-${minute}`,
            meterId:     'water',
            regions:     [],
            registers:   [{...result, registerId: 'value', status, value}],
            status,
            time:        new Date(Date.UTC(2026, 11, 17, 10, minute)).toISOString(),
        }).id;
        const first   = add(0, 100, ReadingStatusEnum.OK);
        add(1, 100, ReadingStatusEnum.REJECTED);
        const wrong   = add(2, 900, ReadingStatusEnum.OK);
        history.setState({meterId: 'water', registerId: 'value', rejectedText: null, rejections: 0, time: '2026-12-17T10:02:00.000Z', value: 900});

        expect(history.deleteReadings('water', [wrong, 4711])).toEqual(['water-2']);
        expect(history.getState('water', 'value')).toEqual({meterId: 'water', registerId: 'value', rejectedText: null, rejections: 0, time: '2026-12-17T10:00:00.000Z', value: 100});
        expect(history.getReadings('water', 10)).toHaveLength(2);
        expect(history.countReadings('water')).toBe(2);
        expect(history.getReadings('water', 1, null, 1).map((reading) => reading.id)).toEqual([first]);
        expect(history.deleteReadings('other', [first])).toEqual([]);
        expect(history.deleteReadings('water', [])).toEqual([]);
        history.deleteReadings('water', [first]);
        expect(history.getState('water', 'value')).toBeNull();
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
