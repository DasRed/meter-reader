import type MeterKindEnum from '@/enum/MeterKindEnum';
import type MeterInterface from '@/model/meter/MeterInterface';
import type GeneralSettingsInterface from '@/model/settings/GeneralSettingsInterface';
import type KindPresetInterface from '@/model/settings/KindPresetInterface';
import type MeterTemplateInterface from '@/model/settings/MeterTemplateInterface';
import type ModelSettingsInterface from '@/model/settings/ModelSettingsInterface';
import type MQTTSettingsInterface from '@/model/settings/MQTTSettingsInterface';

export default interface SettingsInterface {
    general: GeneralSettingsInterface;
    /** Unit, icon, device class and largest change per kind of meter */
    kinds: Record<MeterKindEnum, KindPresetInterface>;
    /** Template for every meter */
    meterDefaults: MeterTemplateInterface;
    meters: MeterInterface[];
    models: ModelSettingsInterface;
    mqtt: MQTTSettingsInterface;
    /** Format of the file, raised when the structure changes */
    version: number;
}
