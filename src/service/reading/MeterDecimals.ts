import type MeterInterface from '@/model/meter/MeterInterface';

export default class MeterDecimals {
    /** Digits after the decimal point that the settings of a meter produce. */
    static of(meter: MeterInterface): number {
        const extended = meter.value.extendedResolution && meter.recognition.regions.length > 0 ? 1 : 0;

        return Math.max(0, -meter.value.decimalShift) + extended;
    }
}
