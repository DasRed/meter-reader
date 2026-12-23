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

    it('keeps the days of a meter between 3 and 365', async () => {
        writeFileSync(path.join(directory, 'settings.yaml'), 'meters:\n  - id: a\n    name: A\n    kind: gas\n    historyDays: 1\n  - id: b\n    name: B\n    kind: gas\n    historyDays: 1000\n  - id: c\n    name: C\n    kind: gas\n    historyDays: 14\n');
        const settings = await store().get();

        expect(settings.meters.map((meter) => meter.historyDays)).toEqual([3, 365, 14]);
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

    it('adds the fine rotation of older settings to one angle', () => {
        const defaults = SettingsDefaults.settings();
        const angle    = (image: Record<string, unknown>): {fine: boolean; rotation: number} => {
            const meter = SettingsDefaults.meter(defaults, 'water', 'Water', MeterKindEnum.WATER, {image});

            return {fine: 'fineRotation' in meter.image, rotation: meter.image.rotation};
        };

        expect(angle({fineRotation: 13, rotation: 180})).toEqual({fine: false, rotation: 193});
        expect(angle({fineRotation: -2.7, rotation: 0})).toEqual({fine: false, rotation: 357.3});
        expect(angle({rotation: 271.25})).toEqual({fine: false, rotation: 271.3});
        expect(angle({rotation: 360})).toEqual({fine: false, rotation: 0});

        const normalized = (SettingsStore as unknown as {normalize: (raw: unknown) => {meterDefaults: {image: Record<string, unknown>}}}).normalize({meterDefaults: {image: {fineRotation: 1.5, rotation: 90}}});
        expect(normalized.meterDefaults.image).toMatchObject({rotation: 91.5});
        expect('fineRotation' in normalized.meterDefaults.image).toBe(false);
    });
});
