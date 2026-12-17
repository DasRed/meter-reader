import RegionKindEnum from '@/enum/RegionKindEnum';
import type MeterValueInterface from '@/model/meter/MeterValueInterface';
import ValueComposer from '@/service/reading/ValueComposer';
import {describe, expect, it} from 'vitest';

const OPTIONS: MeterValueInterface = {continuousLastDigit: false, decimalShift: -3, extendedResolution: false, ignoreLeadingNaN: false, transitionStart: 9.2};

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

    it('moves the decimal point', () => {
        expect(ValueComposer.shift('793106', -3)).toEqual({decimals: 3, text: '793.106'});
        expect(ValueComposer.shift('5', -3)).toEqual({decimals: 3, text: '0.005'});
        expect(ValueComposer.shift('42', 2)).toEqual({decimals: 0, text: '4200'});
    });
});
