import type MeterInterface from '@/model/meter/MeterInterface';
import type MeterStateInterface from '@/model/reading/MeterStateInterface';
import type RegisterValueInterface from '@/model/ui/RegisterValueInterface';
import MeterDecimals from '@/service/reading/MeterDecimals';
import RegisterName from '@/service/ui/RegisterName';
import ValueFormat from '@/service/ui/ValueFormat';

type StateType = (registerId: string) => MeterStateInterface | null;

/** The last values of all registers of a meter, formatted, each with its name. */
export default class MeterValueText {
    static entries(meter: MeterInterface, state: StateType, locale: string, numbered: (number: number) => string): RegisterValueInterface[] {
        return meter.registers.map((register, index) => ({
            label: RegisterName.of(register, index, numbered),
            value: ValueFormat.format(state(register.id)?.value ?? null, Math.min(meter.homeAssistant.precision, MeterDecimals.of(meter, register)), locale),
        }));
    }
}
