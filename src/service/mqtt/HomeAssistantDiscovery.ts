import type MeterInterface from '@/model/meter/MeterInterface';
import type MeterRegisterInterface from '@/model/meter/MeterRegisterInterface';
import type MQTTSettingsInterface from '@/model/settings/MQTTSettingsInterface';
import MeterDecimals from '@/service/reading/MeterDecimals';
import SettingsDefaults from '@/service/settings/SettingsDefaults';
import RegisterName from '@/service/ui/RegisterName';

interface DiscoveryMessageInterface {
    payload: Record<string, unknown>;
    topic: string;
}

/**
 * Discovery messages of a meter: one device with value, raw value and rate per register, and status, error, last
 * reading, image and a read button for the whole meter. The register "value" keeps the unique ids of version 2.
 * Entities of the whole meter are named after its only register, so a meter of version 2 keeps its entity ids, or after
 * the meter when it has several.
 */
export default class HomeAssistantDiscovery {
    static availabilityTopic(mqtt: MQTTSettingsInterface): string {
        return `${mqtt.baseTopic}/availability`;
    }

    /** Object id without domain that the other entities of a register start with. */
    protected static base(register: MeterRegisterInterface, meter: MeterInterface): string {
        const entityId = HomeAssistantDiscovery.objectId(meter, register);

        return entityId.endsWith('_value') ? entityId.slice(0, -'_value'.length) : entityId;
    }

    static commandTopic(mqtt: MQTTSettingsInterface, meter: MeterInterface): string {
        return `${mqtt.baseTopic}/${meter.id}/read`;
    }

    static imageTopic(mqtt: MQTTSettingsInterface, meter: MeterInterface): string {
        return `${mqtt.baseTopic}/${meter.id}/image`;
    }

    /** Key of an entity of a register in topics and unique ids: the first register of version 2 has none. */
    protected static key(register: MeterRegisterInterface, name: string): string {
        return register.id === SettingsDefaults.FIRST_REGISTER ? name : `${register.id.replaceAll('-', '_')}_${name}`;
    }

    static messages(mqtt: MQTTSettingsInterface, meter: MeterInterface, version: string): DiscoveryMessageInterface[] {
        const unique     = `meter_reader_${meter.id.replaceAll('-', '_')}`;
        const several    = meter.registers.length > 1;
        const base       = several ? meter.id.replaceAll('-', '_') : HomeAssistantDiscovery.base(meter.registers[0], meter);
        const stateTopic = HomeAssistantDiscovery.stateTopic(mqtt, meter);
        const ha         = meter.homeAssistant;
        const shared     = {
            availability_topic: HomeAssistantDiscovery.availabilityTopic(mqtt),
            device:             {
                identifiers:  [unique],
                manufacturer: 'DasRed',
                model:        'Meter Reader',
                name:         meter.name,
                sw_version:   version,
            },
            origin:             {
                name:        'meter-reader',
                support_url: 'https://github.com/DasRed/meter-reader',
                sw_version:  version,
            },
        };
        const topic      = (component: string, key: string): string => `${mqtt.discoveryPrefix}/${component}/${unique}/${key}/config`;
        const messages: DiscoveryMessageInterface[] = [];

        meter.registers.forEach((register, index) => {
            const name          = RegisterName.of(register, index, (number) => `Register ${number}`);
            const registerBase  = HomeAssistantDiscovery.base(register, meter);
            const registerState = HomeAssistantDiscovery.registerStateTopic(mqtt, meter, register);
            const key           = (entity: string): string => HomeAssistantDiscovery.key(register, entity);
            const value: Record<string, unknown> = {
                ...shared,
                default_entity_id:           `sensor.${HomeAssistantDiscovery.objectId(meter, register)}`,
                json_attributes_topic:       registerState,
                name:                        several ? name : null,
                state_topic:                 HomeAssistantDiscovery.valueTopic(mqtt, meter, register),
                suggested_display_precision: Math.min(ha.precision, MeterDecimals.of(meter, register)),
                unique_id:                   `${unique}_${key('value')}`,
            };
            for (const [field, setting] of [['device_class', ha.deviceClass], ['icon', ha.icon], ['state_class', ha.stateClass], ['unit_of_measurement', ha.unit]] as const) {
                if (setting !== '') {
                    value[field] = setting;
                }
            }

            messages.push(
                {payload: value, topic: topic('sensor', key('value'))},
                {
                    payload: {
                        ...shared,
                        default_entity_id: `sensor.${registerBase}_raw`,
                        entity_category:   'diagnostic',
                        icon:              'mdi:numeric',
                        name:              several ? `${name} raw value` : 'Raw value',
                        state_topic:       registerState,
                        unique_id:         `${unique}_${key('raw')}`,
                        value_template:    '{{ value_json.text }}',
                    },
                    topic:   topic('sensor', key('raw')),
                },
                {
                    payload: {
                        ...shared,
                        default_entity_id:   `sensor.${registerBase}_rate`,
                        icon:                'mdi:speedometer',
                        name:                several ? `${name} rate` : 'Rate',
                        state_class:         'measurement',
                        state_topic:         registerState,
                        unique_id:           `${unique}_${key('rate')}`,
                        unit_of_measurement: ha.unit === '' ? '/min' : `${ha.unit}/min`,
                        value_template:      '{{ value_json.rate if value_json.rate is not none else 0 }}',
                    },
                    topic:   topic('sensor', key('rate')),
                },
            );
        });

        messages.push(
            {
                payload: {...shared, default_entity_id: `sensor.${base}_status`, entity_category: 'diagnostic', icon: 'mdi:list-status', name: 'Status', state_topic: stateTopic, unique_id: `${unique}_status`, value_template: '{{ value_json.status }}'},
                topic:   topic('sensor', 'status'),
            },
            {
                payload: {...shared, default_entity_id: `sensor.${base}_error`, entity_category: 'diagnostic', icon: 'mdi:alert-circle-outline', name: 'Error', state_topic: stateTopic, unique_id: `${unique}_error`, value_template: '{{ value_json.message }}'},
                topic:   topic('sensor', 'error'),
            },
            {
                payload: {...shared, default_entity_id: `sensor.${base}_last_reading`, device_class: 'timestamp', entity_category: 'diagnostic', name: 'Last reading', state_topic: stateTopic, unique_id: `${unique}_last_reading`, value_template: '{{ value_json.time }}'},
                topic:   topic('sensor', 'last_reading'),
            },
            {
                payload: {...shared, command_topic: HomeAssistantDiscovery.commandTopic(mqtt, meter), default_entity_id: `button.${base}_read`, icon: 'mdi:camera', name: 'Read now', payload_press: 'PRESS', unique_id: `${unique}_read`},
                topic:   topic('button', 'read'),
            },
        );

        if (ha.publishImage) {
            messages.push({
                payload: {...shared, content_type: 'image/jpeg', default_entity_id: `image.${base}`, image_topic: HomeAssistantDiscovery.imageTopic(mqtt, meter), name: 'Image', unique_id: `${unique}_image`},
                topic:   topic('image', 'image'),
            });
        }

        return messages;
    }

    /** Object id of the value sensor of a register, reduced to what Home Assistant allows. */
    static objectId(meter: MeterInterface, register: MeterRegisterInterface): string {
        const cleaned = register.entityId.toLowerCase().replace(/^sensor\./, '').replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');

        return cleaned === '' ? `${meter.id}_${register.id}`.replaceAll('-', '_') : cleaned;
    }

    /** Value, raw value, rate and error of one register as JSON. */
    static registerStateTopic(mqtt: MQTTSettingsInterface, meter: MeterInterface, register: MeterRegisterInterface): string {
        return `${mqtt.baseTopic}/${meter.id}/${register.id}/state`;
    }

    /** Status, error and time of the whole reading as JSON. */
    static stateTopic(mqtt: MQTTSettingsInterface, meter: MeterInterface): string {
        return `${mqtt.baseTopic}/${meter.id}/state`;
    }

    static valueTopic(mqtt: MQTTSettingsInterface, meter: MeterInterface, register: MeterRegisterInterface): string {
        return `${mqtt.baseTopic}/${meter.id}/${register.id}/value`;
    }
}
