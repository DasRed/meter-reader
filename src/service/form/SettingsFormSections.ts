import FormFieldTypeEnum from '@/enum/FormFieldTypeEnum';
import type FormSectionInterface from '@/model/form/FormSectionInterface';

const CHECK  = FormFieldTypeEnum.CHECK;
const NUMBER = FormFieldTypeEnum.NUMBER;
const TEXT   = FormFieldTypeEnum.TEXT;

/** Settings that are not bound to a meter: MQTT, model repository, history. */
export default class SettingsFormSections {
    static general(): FormSectionInterface[] {
        return [SettingsFormSections.reading(), SettingsFormSections.storage()];
    }

    static reading(): FormSectionInterface {
        return {
            fields: [
                {hint: 'Off, meters are only read on request: with the button or via MQTT', label: 'Read meters on their interval', name: 'general.schedulerEnabled', type: CHECK, wide: true},
            ],
            id:     'reading',
            title:  'Reading',
        };
    }

    static storage(): FormSectionInterface {
        return {
            description: 'Pictures and readings are rotated: the oldest are deleted when a limit is reached',
            fields:      [
                {hint: 'Older readings are deleted with their pictures', label: 'Keep readings for days', max: 3650, min: 1, name: 'general.historyDays', step: 1, type: NUMBER},
                {hint: 'Raw and processed pictures per meter, the oldest are deleted first', label: 'Pictures kept per meter', max: 10000, min: 0, name: 'general.imagesKept', step: 1, type: NUMBER},
            ],
            id:          'storage',
            title:       'Storage',
        };
    }

    static models(): FormSectionInterface[] {
        return [SettingsFormSections.modelUpdates(), SettingsFormSections.modelRepository()];
    }

    static modelRepository(): FormSectionInterface {
        return {
            description: 'The models of AI-on-the-edge are loaded from this GitHub folder',
            fields:      [
                {label: 'Repository', name: 'models.repository', placeholder: 'jomjol/AI-on-the-edge-device', type: TEXT},
                {label: 'Branch', name: 'models.branch', placeholder: 'main', type: TEXT},
                {label: 'Folder', name: 'models.path', placeholder: 'sd-card/config', type: TEXT},
            ],
            id:          'repository',
            title:       'Repository',
        };
    }

    static modelUpdates(): FormSectionInterface {
        return {
            description: 'A version you choose by hand is pinned and left alone by the automatic update',
            fields:      [
                {hint: 'Installs newer versions on its own when the check finds them', label: 'Update automatically', name: 'models.autoUpdate', type: CHECK, wide: true},
                {label: 'Hours between checks', max: 720, min: 1, name: 'models.checkIntervalHours', step: 1, type: NUMBER},
                {hint: 'To switch back without a download; 0 deletes them', label: 'Older versions kept per type', max: 20, min: 0, name: 'models.keepVersions', step: 1, type: NUMBER},
            ],
            id:          'updates',
            title:       'Updates',
        };
    }

    static mqtt(): FormSectionInterface[] {
        return [
            {
                fields: [
                    {label: 'MQTT', name: 'mqtt.enabled', type: CHECK},
                    {hint: 'mqtt://host:1883 or mqtts://host:8883', label: 'Broker', name: 'mqtt.url', placeholder: 'mqtt://homeassistant.local:1883', type: TEXT, wide: true},
                    {label: 'Username', name: 'mqtt.username', type: TEXT},
                    {hint: 'Leave empty to keep the stored one', label: 'Password', name: 'mqtt.password', type: FormFieldTypeEnum.PASSWORD},
                    {label: 'Client id', name: 'mqtt.clientId', type: TEXT},
                ],
                id:     'broker',
                title:  'Broker',
            },
            {
                fields: [
                    {hint: 'Creates the entities in Home Assistant on its own', label: 'MQTT discovery', name: 'mqtt.discoveryEnabled', type: CHECK},
                    {label: 'Discovery prefix', name: 'mqtt.discoveryPrefix', placeholder: 'homeassistant', type: TEXT},
                    {hint: 'Discovery is sent again when Home Assistant reports online here', label: 'Status topic of Home Assistant', name: 'mqtt.statusTopic', placeholder: 'homeassistant/status', type: TEXT},
                    {hint: 'States, availability and commands live below it', label: 'Base topic', name: 'mqtt.baseTopic', placeholder: 'meter-reader', type: TEXT},
                    {hint: 'The broker keeps the last state for new subscribers', label: 'Retain', name: 'mqtt.retain', type: CHECK},
                ],
                id:     'discovery',
                title:  'Home Assistant',
            },
        ];
    }
}
