import type MeterKindEnum from '@/enum/MeterKindEnum';
import type MeterInterface from '@/model/meter/MeterInterface';
import type MeterRegisterInterface from '@/model/meter/MeterRegisterInterface';
import type SettingsInterface from '@/model/settings/SettingsInterface';
import ObjectMerger from '@/service/settings/ObjectMerger';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {parse} from 'yaml';

type TemplateSettingsType = Pick<SettingsInterface, 'kinds' | 'meterDefaults'>;

const ID = /^[a-z0-9][a-z0-9-]{0,39}$/;

/**
 * Defaults of the settings and of new meters, read from settings.default.yaml next to the app. Current files are merged
 * onto them, so new fields get a value.
 */
export default class SettingsDefaults {
    protected static cache: {settings: SettingsInterface; source: string} | null = null;
    static readonly FILE_NAME            = 'settings.default.yaml';
    /** The id of the first register of a new meter; it has no prefix in topics and unique ids */
    static readonly FIRST_REGISTER       = 'value';
    /** Days a meter keeps its readings: when the file has no number, and the bounds */
    static readonly HISTORY_DAYS_DEFAULT = 30;
    static readonly HISTORY_DAYS_MAX     = 365;
    static readonly HISTORY_DAYS_MIN     = 3;
    static readonly VERSION              = 3;

    protected static isObject(value: unknown): value is Record<string, unknown> {
        return typeof value === 'object' && value !== null && Array.isArray(value) === false;
    }

    protected static load(): {settings: SettingsInterface; source: string} {
        if (SettingsDefaults.cache === null) {
            const source           = readFileSync(path.join(process.cwd(), SettingsDefaults.FILE_NAME), 'utf8');
            SettingsDefaults.cache = {settings: parse(source) as SettingsInterface, source};
        }

        return SettingsDefaults.cache;
    }

    /**
     * A meter with all values: the template, the values of its kind where the template has none, then its own values.
     * A meter without registers gets the register "value".
     */
    static meter(settings: TemplateSettingsType, id: string, name: string, kind: MeterKindEnum, values: unknown = {}): MeterInterface {
        const preset   = settings.kinds[kind] ?? settings.kinds.other;
        const template = structuredClone(settings.meterDefaults);
        const own      = SettingsDefaults.isObject(values) ? {...values} : {};
        const listed   = Array.isArray(own.registers) && own.registers.length > 0 ? own.registers : [{id: SettingsDefaults.FIRST_REGISTER}];
        delete own.registers;

        const rest: Partial<typeof template> = {...template};
        delete rest.plausibility;
        delete rest.value;
        const base = {
            ...rest,
            homeAssistant: {
                ...template.homeAssistant,
                deviceClass: template.homeAssistant.deviceClass ?? preset.deviceClass,
                icon:        template.homeAssistant.icon ?? preset.icon,
                unit:        template.homeAssistant.unit ?? preset.unit,
            },
            id,
            kind,
            name,
            registers:     [],
        } as MeterInterface;
        delete (base.homeAssistant as unknown as Record<string, unknown>).entityId;

        const meter       = ObjectMerger.merge<MeterInterface>(base, own);
        const days        = Math.round(Number(meter.historyDays));
        meter.historyDays = Number.isFinite(days) ? Math.min(SettingsDefaults.HISTORY_DAYS_MAX, Math.max(SettingsDefaults.HISTORY_DAYS_MIN, days)) : SettingsDefaults.HISTORY_DAYS_DEFAULT;
        meter.registers   = [];
        for (const entry of listed) {
            meter.registers.push(SettingsDefaults.register(settings, meter, entry));
        }

        meter.image.rotation = SettingsDefaults.rotation(meter.image);

        // a region without a known register belongs to the first one
        const known               = new Set(meter.registers.map((register) => register.id));
        meter.recognition.regions = meter.recognition.regions.map((region) => (known.has(region.register) ? region : {...region, register: meter.registers[0].id}));

        return meter;
    }

    /**
     * The angle 0 to 360 with one decimal. Settings of version 1.3 and older turn by a quarter plus a fine rotation;
     * both add up to the same angle, the picture stays the same (180 plus 13 is 193).
     */
    static rotation(image: MeterInterface['image']): number {
        const legacy = image as MeterInterface['image'] & {fineRotation?: unknown};
        const fine   = typeof legacy.fineRotation === 'number' && Number.isFinite(legacy.fineRotation) ? legacy.fineRotation : 0;
        delete legacy.fineRotation;
        const angle  = Number(image.rotation) + fine;

        return Number.isFinite(angle) ? Math.round((((angle % 360) + 360) % 360) * 10) / 10 % 360 : 0;
    }

    /** A register with all values; a missing or taken id becomes register-N, an empty entity id <meter>_<register>. */
    static register(settings: TemplateSettingsType, meter: Pick<MeterInterface, 'id' | 'kind' | 'registers'>, values: unknown = {}): MeterRegisterInterface {
        const preset   = settings.kinds[meter.kind] ?? settings.kinds.other;
        const template = structuredClone(settings.meterDefaults);
        const taken    = new Set(meter.registers.map((register) => register.id));
        const register = ObjectMerger.merge<MeterRegisterInterface>({
            entityId:     '',
            id:           '',
            name:         '',
            plausibility: {...template.plausibility, maxRate: template.plausibility.maxRate ?? preset.maxRate},
            value:        template.value,
        }, values);

        if (ID.test(register.id) === false || taken.has(register.id)) {
            let number = meter.registers.length + 1;
            while (taken.has(`register-${number}`)) {
                number++;
            }
            register.id = `register-${number}`;
        }
        if (register.entityId === '') {
            register.entityId = `${meter.id}_${register.id}`.replaceAll('-', '_');
        }

        return register;
    }

    static settings(): SettingsInterface {
        return structuredClone(SettingsDefaults.load().settings);
    }

    /** The file as it is, with its comments. */
    static source(): string {
        return SettingsDefaults.load().source;
    }
}
