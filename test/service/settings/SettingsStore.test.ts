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
        writeFileSync(path.join(directory, 'settings.yaml'), 'general:\n  historyDays: 7\nmeters:\n  - id: gas\n    name: Gas\n    kind: gas\n');
        const settings = await store().get();

        expect(settings.general).toEqual({historyDays: 7, imagesKept: 100, schedulerEnabled: false});
        expect(settings.meters[0].homeAssistant).toMatchObject({deviceClass: 'gas', entityId: 'gas_value', icon: 'mdi:meter-gas', unit: 'm³'});
        expect(settings.meters[0].plausibility.maxRate).toBe(0.1);
        expect(settings.meters[0].source.intervalSeconds).toBe(300);
    });

    it('converts settings.json of version 1 once', async () => {
        writeFileSync(path.join(directory, 'settings.json'), JSON.stringify({general: {historyDays: 30, imagesKept: 5}, meters: [], version: 1}));
        const settings = store();

        expect((await settings.get()).general.historyDays).toBe(30);
        expect(await settings.exists()).toBe(true);
        expect(existsSync(path.join(directory, 'settings.json'))).toBe(false);
        expect(existsSync(path.join(directory, 'settings.json.migrated'))).toBe(true);
        expect(readFileSync(settings.file, 'utf8')).toContain('historyDays: 30');
    });
});

describe('SettingsDefaults', () => {
    it('takes unit, icon and largest change of the kind, own values win', () => {
        const defaults = SettingsDefaults.settings();
        const meter    = SettingsDefaults.meter(defaults, 'power-main', 'Power', MeterKindEnum.ELECTRICITY, {plausibility: {maxRate: 5}});

        expect(meter.homeAssistant).toMatchObject({deviceClass: 'energy', entityId: 'power_main_value', unit: 'kWh'});
        expect(meter.plausibility.maxRate).toBe(5);
        expect(meter.recognition.digitModel).toBe('dig-class100');
    });
});
