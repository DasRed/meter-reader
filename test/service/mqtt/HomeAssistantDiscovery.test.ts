import MeterKindEnum from '@/enum/MeterKindEnum';
import HomeAssistantDiscovery from '@/service/mqtt/HomeAssistantDiscovery';
import SettingsDefaults from '@/service/settings/SettingsDefaults';
import {describe, expect, it} from 'vitest';

const SETTINGS = SettingsDefaults.settings();

describe('HomeAssistantDiscovery', () => {
    it('names the entities of a meter with one register after it, without a prefix for the register "value"', () => {
        const meter    = SettingsDefaults.meter(SETTINGS, 'wasserzaehler', 'Wasser', MeterKindEnum.WATER, {registers: [{entityId: 'wasserzahler_value', id: 'value'}]});
        const messages = HomeAssistantDiscovery.messages(SETTINGS.mqtt, meter, '1.0.0');
        const value    = messages.find((message) => message.payload.unique_id === 'meter_reader_wasserzaehler_value');

        expect(value?.topic).toBe('homeassistant/sensor/meter_reader_wasserzaehler/value/config');
        expect(value?.payload).toMatchObject({default_entity_id: 'sensor.wasserzahler_value', name: null, state_topic: 'meter-reader/wasserzaehler/value/value'});
        expect(messages.map((message) => message.payload.unique_id)).toEqual([
            'meter_reader_wasserzaehler_value',
            'meter_reader_wasserzaehler_raw',
            'meter_reader_wasserzaehler_rate',
            'meter_reader_wasserzaehler_status',
            'meter_reader_wasserzaehler_error',
            'meter_reader_wasserzaehler_last_reading',
            'meter_reader_wasserzaehler_read',
            'meter_reader_wasserzaehler_image',
        ]);
    });

    it('adds value, raw value and rate per register to one device', () => {
        const meter    = SettingsDefaults.meter(SETTINGS, 'heating', 'Heizstrom', MeterKindEnum.ELECTRICITY, {
            registers: [{entityId: 'heating_high', id: 'value', name: 'HT'}, {entityId: 'heating_low', id: 'low', name: 'NT'}],
        });
        const messages = HomeAssistantDiscovery.messages(SETTINGS.mqtt, meter, '1.0.0');
        const sensors  = messages.filter((message) => message.topic.startsWith('homeassistant/sensor/')).map((message) => [message.payload.default_entity_id, message.payload.name]);

        expect(new Set(messages.map((message) => JSON.stringify(message.payload.device))).size).toBe(1);
        expect(sensors).toEqual([
            ['sensor.heating_high', 'HT'],
            ['sensor.heating_high_raw', 'HT raw value'],
            ['sensor.heating_high_rate', 'HT rate'],
            ['sensor.heating_low', 'NT'],
            ['sensor.heating_low_raw', 'NT raw value'],
            ['sensor.heating_low_rate', 'NT rate'],
            ['sensor.heating_status', 'Status'],
            ['sensor.heating_error', 'Error'],
            ['sensor.heating_last_reading', 'Last reading'],
        ]);
        expect(messages.find((message) => message.topic.startsWith('homeassistant/button/'))?.payload.default_entity_id).toBe('button.heating_read');
        expect(messages.find((message) => message.topic.startsWith('homeassistant/image/'))?.payload.default_entity_id).toBe('image.heating');
        expect(messages.find((message) => message.payload.default_entity_id === 'sensor.heating_low')).toMatchObject({
            payload: {json_attributes_topic: 'meter-reader/heating/low/state', state_topic: 'meter-reader/heating/low/value', unique_id: 'meter_reader_heating_low_value'},
            topic:   'homeassistant/sensor/meter_reader_heating/low_value/config',
        });
    });
});
