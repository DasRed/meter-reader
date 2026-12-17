import type MeterInterface from '@/model/meter/MeterInterface';
import type MQTTSettingsInterface from '@/model/settings/MQTTSettingsInterface';
import MeterDecimals from '@/service/reading/MeterDecimals';

interface DiscoveryMessageInterface {
    payload: Record<string, unknown>;
    topic: string;
}

/** Discovery messages of the entities of a meter: value, raw value, rate, status, error, last reading, image and a read button. */
export default class HomeAssistantDiscovery {
    static availabilityTopic(mqtt: MQTTSettingsInterface): string {
        return `${mqtt.baseTopic}/availability`;
    }

    /** Object id without domain that the other entities of a meter start with. */
    protected static base(meter: MeterInterface): string {
        const entityId = HomeAssistantDiscovery.objectId(meter);

        return entityId.endsWith('_value') ? entityId.slice(0, -'_value'.length) : entityId;
    }

    static commandTopic(mqtt: MQTTSettingsInterface, meter: MeterInterface): string {
        return `${mqtt.baseTopic}/${meter.id}/read`;
    }

    static imageTopic(mqtt: MQTTSettingsInterface, meter: MeterInterface): string {
        return `${mqtt.baseTopic}/${meter.id}/image`;
    }

    static messages(mqtt: MQTTSettingsInterface, meter: MeterInterface, version: string): DiscoveryMessageInterface[] {
        const unique     = `meter_reader_${meter.id.replaceAll('-', '_')}`;
        const base       = HomeAssistantDiscovery.base(meter);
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
        const value: Record<string, unknown> = {
            ...shared,
            default_entity_id:           `sensor.${HomeAssistantDiscovery.objectId(meter)}`,
            json_attributes_topic:       stateTopic,
            name:                        null,
            state_topic:                 HomeAssistantDiscovery.valueTopic(mqtt, meter),
            suggested_display_precision: Math.min(ha.precision, MeterDecimals.of(meter)),
            unique_id:                   `${unique}_value`,
        };
        for (const [key, setting] of [['device_class', ha.deviceClass], ['icon', ha.icon], ['state_class', ha.stateClass], ['unit_of_measurement', ha.unit]] as const) {
            if (setting !== '') {
                value[key] = setting;
            }
        }

        const messages: DiscoveryMessageInterface[] = [
            {payload: value, topic: topic('sensor', 'value')},
            {
                payload: {...shared, default_entity_id: `sensor.${base}_raw`, entity_category: 'diagnostic', icon: 'mdi:numeric', name: 'Raw value', state_topic: stateTopic, unique_id: `${unique}_raw`, value_template: '{{ value_json.text }}'},
                topic:   topic('sensor', 'raw'),
            },
            {
                payload: {
                    ...shared,
                    default_entity_id:   `sensor.${base}_rate`,
                    icon:                'mdi:speedometer',
                    name:                'Rate',
                    state_class:         'measurement',
                    state_topic:         stateTopic,
                    unique_id:           `${unique}_rate`,
                    unit_of_measurement: ha.unit === '' ? '/min' : `${ha.unit}/min`,
                    value_template:      '{{ value_json.rate if value_json.rate is not none else 0 }}',
                },
                topic:   topic('sensor', 'rate'),
            },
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
        ];

        if (ha.publishImage) {
            messages.push({
                payload: {...shared, content_type: 'image/jpeg', default_entity_id: `image.${base}`, image_topic: HomeAssistantDiscovery.imageTopic(mqtt, meter), name: 'Image', unique_id: `${unique}_image`},
                topic:   topic('image', 'image'),
            });
        }

        return messages;
    }

    /** Object id of the value entity, reduced to what Home Assistant allows. */
    static objectId(meter: MeterInterface): string {
        const cleaned = meter.homeAssistant.entityId.toLowerCase().replace(/^sensor\./, '').replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');

        return cleaned === '' ? `${meter.id.replaceAll('-', '_')}_value` : cleaned;
    }

    static stateTopic(mqtt: MQTTSettingsInterface, meter: MeterInterface): string {
        return `${mqtt.baseTopic}/${meter.id}/state`;
    }

    static valueTopic(mqtt: MQTTSettingsInterface, meter: MeterInterface): string {
        return `${mqtt.baseTopic}/${meter.id}/value`;
    }
}
