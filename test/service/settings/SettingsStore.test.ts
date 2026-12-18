import LogLevelEnum from '@/enum/LogLevelEnum';
import MeterKindEnum from '@/enum/MeterKindEnum';
import Logger from '@/service/log/Logger';
import SettingsDefaults from '@/service/settings/SettingsDefaults';
import SettingsStore from '@/service/settings/SettingsStore';
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';

describe('SettingsStore', () => {
    let directory = '';

    beforeEach(() => {
        directory = mkdtempSync(path.join(tmpdir(), 'meter-reader-settings-'));
    });

    afterEach(() => {
        rmSync(directory, {force: true, recursive: true});
    });

    const store = (): SettingsStore => new SettingsStore({directory, logger: new Logger(LogLevelEnum.ERROR, 'test')});

    it('has no file and the defaults until the first update', async () => {
        const settings = store();

        expect(await settings.exists()).toBe(false);
        expect((await settings.get()).general.schedulerEnabled).toBe(false);
        expect((await settings.get()).mqtt).toMatchObject({enabled: false, url: ''});
        expect(existsSync(settings.file)).toBe(false);
    });

    it('writes YAML with the comments of the defaults and keeps them on later changes', async () => {
        const settings = store();
        await settings.update((current) => {
            current.mqtt.url = 'mqtt://broker:1883';
        });
        await settings.update((current) => {
            current.general.imagesKept = 20;
        });

        const source = readFileSync(settings.file, 'utf8');
        expect(source).toMatch(/^# Settings of meter-reader, written by the web UI/);
        expect(source).not.toContain('# Default settings of meter-reader');
        expect(source).toContain('# Format of the file');
        expect(source).toContain('# Address of the broker: mqtt://host:1883 or mqtts://host:8883.');
        expect(source).toContain('url: mqtt://broker:1883');
        expect(source).toContain('imagesKept: 20');
        expect(await settings.exists()).toBe(true);

        const reread = await store().get();
        expect(reread.general.imagesKept).toBe(20);
        expect(reread.mqtt.url).toBe('mqtt://broker:1883');
    });

    it('fills missing values of a short file from the defaults', async () => {
        writeFileSync(path.join(directory, 'settings.yaml'), 'general:\n  imagesKept: 7\nmeters:\n  - id: gas\n    name: Gas\n    kind: gas\n');
        const settings = await store().get();

        expect(settings.general).toEqual({imagesKept: 7, schedulerEnabled: false});
        expect(settings.meters[0].historyDays).toBe(30);
        expect(settings.meters[0].homeAssistant).toMatchObject({deviceClass: 'gas', icon: 'mdi:meter-gas', unit: 'm³'});
        expect(settings.meters[0].registers).toHaveLength(1);
        expect(settings.meters[0].registers[0]).toMatchObject({entityId: 'gas_value', id: 'value', name: ''});
        expect(settings.meters[0].registers[0].plausibility.maxRate).toBe(0.1);
        expect(settings.meters[0].source.intervalSeconds).toBe(300);
    });

    it('turns value, plausibility and entity id of a version 2 meter into its first register', async () => {
        writeFileSync(path.join(directory, 'settings.yaml'), [
            'version: 2',
            'meterDefaults:',
            '  homeAssistant:',
            '    entityId: ""',
            'meters:',
            '  - id: wasserzaehler',
            '    name: Wasser',
            '    kind: water',
            '    value: {decimalShift: -3}',
            '    plausibility: {maxRate: 0.5}',
            '    homeAssistant: {entityId: wasserzahler_value, precision: 3}',
            '    recognition:',
            '      regions:',
            '        - {id: a, name: dig1, kind: digit, x: 1, y: 2, width: 3, height: 4, counterClockwise: false}',
            '',
        ].join('\n'));
        const settings = store();
        const meter    = (await settings.get()).meters[0];

        expect(meter.registers).toEqual([expect.objectContaining({entityId: 'wasserzahler_value', id: 'value', name: ''})]);
        expect(meter.registers[0].value.decimalShift).toBe(-3);
        expect(meter.registers[0].plausibility.maxRate).toBe(0.5);
        expect(meter.recognition.regions[0].register).toBe('value');
        expect(meter).not.toHaveProperty('value');
        expect(meter).not.toHaveProperty('plausibility');
        expect(meter.homeAssistant).not.toHaveProperty('entityId');

        await settings.update(() => undefined);
        const source = readFileSync(settings.file, 'utf8');
        expect(source).toContain('version: 3');
        expect(source).toContain('entityId: wasserzahler_value');
        expect(source).not.toMatch(/^    plausibility:/m);
        expect(source).not.toMatch(/^    value:/m);
    });

    it('converts settings.json of version 1 once', async () => {
        writeFileSync(path.join(directory, 'settings.json'), JSON.stringify({general: {imagesKept: 5}, meters: [], version: 1}));
        const settings = store();

        expect((await settings.get()).general.imagesKept).toBe(5);
        expect(await settings.exists()).toBe(true);
        expect(existsSync(path.join(directory, 'settings.json'))).toBe(false);
        expect(existsSync(path.join(directory, 'settings.json.migrated'))).toBe(true);
        expect(readFileSync(settings.file, 'utf8')).toContain('imagesKept: 5');
    });

    it('keeps the days of a meter between 3 and 365 and drops the days of all meters of version 3', async () => {
        writeFileSync(path.join(directory, 'settings.yaml'), 'general:\n  historyDays: 90\nmeters:\n  - id: a\n    name: A\n    kind: gas\n    historyDays: 1\n  - id: b\n    name: B\n    kind: gas\n    historyDays: 1000\n  - id: c\n    name: C\n    kind: gas\n    historyDays: 14\n');
        const settings = await store().get();

        expect(settings.meters.map((meter) => meter.historyDays)).toEqual([3, 365, 14]);
        expect('historyDays' in settings.general).toBe(false);
    });
});

describe('SettingsDefaults', () => {
    it('takes unit, icon and largest change of the kind, own values win', () => {
        const defaults = SettingsDefaults.settings();
        const meter    = SettingsDefaults.meter(defaults, 'power-main', 'Power', MeterKindEnum.ELECTRICITY, {registers: [{plausibility: {maxRate: 5}}, {id: 'low'}]});

        expect(meter.homeAssistant).toMatchObject({deviceClass: 'energy', unit: 'kWh'});
        expect(meter.registers.map((register) => [register.id, register.entityId, register.plausibility.maxRate])).toEqual([
            ['register-1', 'power_main_register_1', 5],
            ['low', 'power_main_low', defaults.kinds.electricity.maxRate],
        ]);
        expect(meter.recognition.digitModel).toBe('dig-class100');
    });

    it('gives a new register a free id and moves regions of unknown registers to the first one', () => {
        const defaults = SettingsDefaults.settings();
        const meter    = SettingsDefaults.meter(defaults, 'heating', 'Heating', MeterKindEnum.ELECTRICITY, {
            recognition: {regions: [{counterClockwise: false, height: 4, id: 'a', kind: 'digit', name: 'dig1', register: 'gone', width: 3, x: 1, y: 2}]},
            registers:   [{id: 'high'}, {id: 'high'}],
        });

        expect(meter.registers.map((register) => register.id)).toEqual(['high', 'register-2']);
        expect(meter.recognition.regions[0].register).toBe('high');
        expect(SettingsDefaults.register(defaults, meter).id).toBe('register-3');
    });
});
