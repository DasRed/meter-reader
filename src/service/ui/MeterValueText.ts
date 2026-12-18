import type MeterInterface from '@/model/meter/MeterInterface';
import type MeterStateInterface from '@/model/reading/MeterStateInterface';
import MeterDecimals from '@/service/reading/MeterDecimals';
import ValueFormat from '@/service/ui/ValueFormat';

type StateType = (registerId: string) => MeterStateInterface | null;

/** The last values of all registers of a meter in one line, e.g. "12.345,6 · 2.345,1 kWh". */
export default class MeterValueText {
    static of(meter: MeterInterface, state: StateType, locale: string): string {
        return `${MeterValueText.values(meter, state, locale)} ${meter.homeAssistant.unit}`.trim();
    }

    /** Without the unit. */
    static values(meter: MeterInterface, state: StateType, locale: string): string {
        return meter.registers.map((register) => ValueFormat.format(state(register.id)?.value ?? null, Math.min(meter.homeAssistant.precision, MeterDecimals.of(meter, register)), locale)).join(' · ');
    }
}
