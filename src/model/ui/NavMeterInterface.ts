import type RegisterValueInterface from '@/model/ui/RegisterValueInterface';

/** A meter as the sidebar lists it: id, name, unit and the formatted value of every register. */
export default interface NavMeterInterface {
    id: string;
    name: string;
    unit: string;
    values: RegisterValueInterface[];
}
