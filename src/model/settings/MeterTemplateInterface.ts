import type MeterHomeAssistantInterface from '@/model/meter/MeterHomeAssistantInterface';
import type MeterInterface from '@/model/meter/MeterInterface';
import type MeterPlausibilityInterface from '@/model/meter/MeterPlausibilityInterface';

/** Defaults of every meter; null takes the value of the kind of the meter. */
export default interface MeterTemplateInterface extends Omit<MeterInterface, 'homeAssistant' | 'id' | 'kind' | 'name' | 'plausibility'> {
    homeAssistant: Omit<MeterHomeAssistantInterface, 'deviceClass' | 'icon' | 'unit'> & {deviceClass: string | null; icon: string | null; unit: string | null};
    plausibility: Omit<MeterPlausibilityInterface, 'maxRate'> & {maxRate: number | null};
}
