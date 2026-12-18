import type MeterInterface from '@/model/meter/MeterInterface';
import type MeterRegisterInterface from '@/model/meter/MeterRegisterInterface';

export default class MeterDecimals {
    /** Digits after the decimal point that the settings of a register produce. */
    static of(meter: MeterInterface, register: MeterRegisterInterface): number {
        const regions  = meter.recognition.regions.filter((region) => region.register === register.id).length;
        const extended = register.value.extendedResolution && regions > 0 ? 1 : 0;

        return Math.max(0, -register.value.decimalShift) + extended;
    }
}
