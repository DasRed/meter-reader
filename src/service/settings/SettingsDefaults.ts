import type MeterKindEnum from '@/enum/MeterKindEnum';
import type MeterInterface from '@/model/meter/MeterInterface';
import type SettingsInterface from '@/model/settings/SettingsInterface';
import ObjectMerger from '@/service/settings/ObjectMerger';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {parse} from 'yaml';

/**
 * Defaults of the settings and of new meters, read from settings.default.yaml next to the app. Current files are merged
 * onto them, so new fields get a value.
 */
export default class SettingsDefaults {
    protected static cache: {settings: SettingsInterface; source: string} | null = null;
    static readonly FILE_NAME = 'settings.default.yaml';
    static readonly VERSION   = 2;

    protected static load(): {settings: SettingsInterface; source: string} {
        if (SettingsDefaults.cache === null) {
            const source           = readFileSync(path.join(process.cwd(), 'settings.default.yaml'), 'utf8');
            SettingsDefaults.cache = {settings: parse(source) as SettingsInterface, source};
        }

        return SettingsDefaults.cache;
    }

    /** A meter with all values: the template, the values of its kind where the template has none, then its own values. */
    static meter(settings: Pick<SettingsInterface, 'kinds' | 'meterDefaults'>, id: string, name: string, kind: MeterKindEnum, values: unknown = {}): MeterInterface {
        const preset   = settings.kinds[kind] ?? settings.kinds.other;
        const template = structuredClone(settings.meterDefaults);
        const base     = {
            ...template,
            homeAssistant: {
                ...template.homeAssistant,
                deviceClass: template.homeAssistant.deviceClass ?? preset.deviceClass,
                entityId:    template.homeAssistant.entityId === '' ? `${id.replaceAll('-', '_')}_value` : template.homeAssistant.entityId,
                icon:        template.homeAssistant.icon ?? preset.icon,
                unit:        template.homeAssistant.unit ?? preset.unit,
            },
            id,
            kind,
            name,
            plausibility:  {...template.plausibility, maxRate: template.plausibility.maxRate ?? preset.maxRate},
        };

        return ObjectMerger.merge<MeterInterface>(base, values);
    }

    static settings(): SettingsInterface {
        return structuredClone(SettingsDefaults.load().settings);
    }

    /** The file as it is, with its comments. */
    static source(): string {
        return SettingsDefaults.load().source;
    }
}
