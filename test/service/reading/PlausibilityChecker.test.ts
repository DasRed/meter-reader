import MaxRateTypeEnum from '@/enum/MaxRateTypeEnum';
import ReadingStatusEnum from '@/enum/ReadingStatusEnum';
import type MeterPlausibilityInterface from '@/model/meter/MeterPlausibilityInterface';
import type PreviousValueInterface from '@/model/reading/PreviousValueInterface';
import PlausibilityChecker from '@/service/reading/PlausibilityChecker';
import {describe, expect, it} from 'vitest';

const OPTIONS: MeterPlausibilityInterface = {
    acceptAfterRejections:      0,
    allowNegative:              false,
    changeThreshold:            0,
    maxRate:                    0.5,
    maxRateType:                MaxRateTypeEnum.ABSOLUTE,
    previousValueMaxAgeMinutes: 0,
    usePreviousForNaN:          true,
};
const NOW                                = new Date('2026-12-17T12:00:00Z');
const PREVIOUS: PreviousValueInterface   = {rejectedText: null, rejections: 0, time: '2026-12-17T11:55:00Z', value: 793.106};

function check(text: string, options: Partial<MeterPlausibilityInterface> = {}, previous: PreviousValueInterface | null = PREVIOUS): ReturnType<typeof PlausibilityChecker.check> {
    return PlausibilityChecker.check({composed: {decimals: 3, digits: [], text}, now: NOW, options: {...OPTIONS, ...options}, previous});
}

describe('PlausibilityChecker', () => {
    it('accepts a rising value and gives the rate per minute', () => {
        const result = check('00793.111');

        expect(result.status).toBe(ReadingStatusEnum.OK);
        expect(result.value).toBe(793.111);
        expect(result.rate).toBeCloseTo(0.001);
    });

    it('accepts the first value without a previous one', () => {
        expect(check('00793.106', {}, null).status).toBe(ReadingStatusEnum.OK);
    });

    it('rejects a falling value and keeps the previous one', () => {
        const result = check('00793.100');

        expect(result.status).toBe(ReadingStatusEnum.REJECTED);
        expect(result.error).toBe('Value is lower than the previous one');
        expect(result.value).toBe(793.106);
    });

    it('allows a falling value if asked', () => {
        expect(check('00793.100', {allowNegative: true}).status).toBe(ReadingStatusEnum.OK);
    });

    it('rejects a jump above the largest change', () => {
        const result = check('00893.106');

        expect(result.status).toBe(ReadingStatusEnum.REJECTED);
        expect(result.errorValues).toEqual({change: '100.000', previous: '793.106', value: '00893.106'});
    });

    it('measures the largest change per minute', () => {
        expect(check('00794.106', {maxRate: 0.1, maxRateType: MaxRateTypeEnum.PER_MINUTE}).status).toBe(ReadingStatusEnum.REJECTED);
        expect(check('00793.406', {maxRate: 0.1, maxRateType: MaxRateTypeEnum.PER_MINUTE}).status).toBe(ReadingStatusEnum.OK);
    });

    it('accepts a rejected value after it came often enough in a row', () => {
        const previous = {...PREVIOUS, rejectedText: '00893.106', rejections: 2};

        expect(check('00893.106', {acceptAfterRejections: 3}, previous).status).toBe(ReadingStatusEnum.OK);
        expect(check('00893.106', {acceptAfterRejections: 4}, previous).status).toBe(ReadingStatusEnum.REJECTED);
    });

    it('ignores jitter below the threshold', () => {
        expect(check('00793.105', {changeThreshold: 1}).value).toBe(793.106);
    });

    it('fills unreadable positions from the previous value', () => {
        const result = check('0079N.1N6');

        expect(result.text).toBe('00793.106');
        expect(result.status).toBe(ReadingStatusEnum.OK);
    });

    it('fails on unreadable positions without a usable previous value', () => {
        expect(check('0079N.106', {}, null).status).toBe(ReadingStatusEnum.ERROR);
        expect(check('0079N.106', {previousValueMaxAgeMinutes: 1}).status).toBe(ReadingStatusEnum.ERROR);
        expect(check('0079N.106', {usePreviousForNaN: false}).status).toBe(ReadingStatusEnum.ERROR);
    });
});
