import type MeterPlausibilityInterface from '@/model/meter/MeterPlausibilityInterface';
import type MeterValueInterface from '@/model/meter/MeterValueInterface';

/** One register of a meter, e.g. high and low tariff of an electricity meter: own regions, own value, own sensor. */
export default interface MeterRegisterInterface {
    /** Object id of the value sensor, e.g. heating_high becomes sensor.heating_high */
    entityId: string;
    /** Lower case letters, digits and dashes; part of topics and unique ids, never changed */
    id: string;
    /** Shown in the web UI and as name of the sensors, empty on a meter with only one register */
    name: string;
    plausibility: MeterPlausibilityInterface;
    value: MeterValueInterface;
}
