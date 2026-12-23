import RegionKindEnum from '@/enum/RegionKindEnum';
import type MeterValueInterface from '@/model/meter/MeterValueInterface';
import ValueComposer from '@/service/reading/ValueComposer';
import {describe, expect, it} from 'vitest';

const OPTIONS: MeterValueInterface = {analogCarryCheck: false, continuousLastDigit: false, decimalShift: -3, extendedResolution: false, ignoreLeadingNaN: false, transitionStart: 9.2};

function digits(...values: (number | null)[]): {integer: boolean; kind: RegionKindEnum; value: number | null}[] {
    return values.map((value) => ({integer: false, kind: RegionKindEnum.DIGIT, value}));
}

// two rolls and two pointers
function pointers(higher: number, lower: number): {integer: boolean; kind: RegionKindEnum; value: number | null}[] {
    return [
        ...digits(1, 2),
        {integer: false, kind: RegionKindEnum.ANALOG, value: higher},
        {integer: false, kind: RegionKindEnum.ANALOG, value: lower},
    ];
}

// the Sensus meter with the last roll before four pointers
function sensus(roll: number, pointer: number): {integer: boolean; kind: RegionKindEnum; value: number | null}[] {
    return [
        ...digits(0, 0.1, 1, 4.0, roll),
        ...[pointer, 3.4, 1.5, 1.4].map((value) => ({integer: false, kind: RegionKindEnum.ANALOG, value})),
    ];
}

describe('ValueComposer', () => {
    it('reads the water meter from the camera as 00793.106', () => {
        const result = ValueComposer.compose(digits(0, 0, 7.1, 9, 3, 1.1, 0.3, 6.3), OPTIONS);

        expect(result.text).toBe('00793.106');
        expect(result.decimals).toBe(3);
    });

    it('keeps a roll between two digits on the lower one while the next position has not passed zero', () => {
        expect(ValueComposer.compose(digits(1, 2.8, 9.5), {...OPTIONS, decimalShift: 0}).text).toBe('129');
        expect(ValueComposer.compose(digits(1, 2.8, 0.2), {...OPTIONS, decimalShift: 0}).text).toBe('130');
    });

    it('marks unreadable positions with N', () => {
        expect(ValueComposer.compose(digits(0, null, 3), {...OPTIONS, decimalShift: -1}).text).toBe('0N.3');
    });

    it('drops unreadable leading positions if asked', () => {
        expect(ValueComposer.compose(digits(null, 4, 2), {...OPTIONS, decimalShift: 0, ignoreLeadingNaN: true}).text).toBe('42');
    });

    it('reads pointers with the help of the next lower pointer', () => {
        // the lower pointer has just passed zero, so the higher one is a little behind
        expect(ValueComposer.compose(pointers(3.9, 1.2), {...OPTIONS, decimalShift: -2}).text).toBe('12.41');
        expect(ValueComposer.compose(pointers(3.5, 4.8), {...OPTIONS, decimalShift: -2}).text).toBe('12.34');
    });

    it('reads a pointer just past a digit as the digit before while the lower pointer has not passed zero', () => {
        // water meter of a friend: rolls 00138, pointers 3.3, 9.8, 7.3, 2.5 are 0.2972, not 0.3972
        const meter = [
            ...digits(0, 0, 1, 3.1, 8.2),
            ...[3.3, 9.8, 7.3, 2.5].map((value) => ({integer: false, kind: RegionKindEnum.ANALOG, value})),
        ];

        expect(ValueComposer.compose(meter, {...OPTIONS, analogCarryCheck: true, decimalShift: -4}).text).toBe('00138.2972');
        expect(ValueComposer.compose(meter, {...OPTIONS, decimalShift: -4}).text).toBe('00138.3972');
        // a lower pointer in its first half keeps the digit, and so do the usual cases
        expect(ValueComposer.compose(pointers(3.3, 1.0), {...OPTIONS, analogCarryCheck: true, decimalShift: -2}).text).toBe('12.31');
        expect(ValueComposer.compose(pointers(3.9, 1.2), {...OPTIONS, analogCarryCheck: true, decimalShift: -2}).text).toBe('12.41');
        expect(ValueComposer.compose(pointers(3.5, 4.8), {...OPTIONS, analogCarryCheck: true, decimalShift: -2}).text).toBe('12.34');
        expect(ValueComposer.compose(pointers(0.2, 9.7), {...OPTIONS, analogCarryCheck: true, decimalShift: -2}).text).toBe('12.99');
        // a pointer that has not reached its digit yet stays on the digit before and is not lowered once more
        expect(ValueComposer.compose(pointers(2.9, 8.0), {...OPTIONS, analogCarryCheck: true, decimalShift: -2}).text).toBe('12.28');
        expect(ValueComposer.compose(pointers(2.6, 9.8), {...OPTIONS, analogCarryCheck: true, decimalShift: -2}).text).toBe('12.29');
        // after the lower pointer has passed zero the higher one moves on
        expect(ValueComposer.compose(pointers(3.1, 0.3), {...OPTIONS, analogCarryCheck: true, decimalShift: -2}).text).toBe('12.30');
        expect(ValueComposer.compose(pointers(2.9, 0.3), {...OPTIONS, analogCarryCheck: true, decimalShift: -2}).text).toBe('12.30');
    });

    it('keeps the last digit when a continuous roll does not match the pointer', () => {
        const options = {...OPTIONS, continuousLastDigit: true, decimalShift: -4};

        expect(ValueComposer.compose(sensus(0.1, 6.1), options).text).toBe('00140.6311');
        expect(ValueComposer.compose(sensus(0.6, 6.1), options).text).toBe('00140.6311');
        expect(ValueComposer.compose(sensus(0.95, 9.6), options).text).toBe('00140.9311');
        expect(ValueComposer.compose(sensus(1.0, 0.2), options).text).toBe('00141.0311');
    });

    it('moves the decimal point', () => {
        expect(ValueComposer.shift('793106', -3)).toEqual({decimals: 3, text: '793.106'});
        expect(ValueComposer.shift('5', -3)).toEqual({decimals: 3, text: '0.005'});
        expect(ValueComposer.shift('42', 2)).toEqual({decimals: 0, text: '4200'});
    });
});
