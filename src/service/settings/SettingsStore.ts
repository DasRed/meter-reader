import type MeterInterface from '@/model/meter/MeterInterface';
import type SettingsInterface from '@/model/settings/SettingsInterface';
import type Logger from '@/service/log/Logger';
import Mutex from '@/service/Mutex';
import ObjectMerger from '@/service/settings/ObjectMerger';
import SettingsDefaults from '@/service/settings/SettingsDefaults';
import YAMLDocumentSync from '@/service/settings/YAMLDocumentSync';
import {EventEmitter} from 'node:events';
import {access, mkdir, readFile, rename, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {isMap, isScalar, parse, parseDocument} from 'yaml';

interface SettingsStoreConstructorOptionInterface {
    directory: string;
    logger: Logger;
}

/**
 * Settings as settings.yaml in the config folder. Missing values come from settings.default.yaml; the file is written
 * atomically, keeps its comments and every change is announced. Until the setup wizard saves it, there is no file.
 */
export default class SettingsStore extends EventEmitter<{change: [SettingsInterface]}> {
    static readonly FILE_NAME = 'settings.yaml';
    protected static readonly HEADER = [
        ' Settings of meter-reader, written by the web UI; comments are kept.',
        ' Values that are missing here are taken from settings.default.yaml, which describes all of them.',
    ].join('\n');
    protected cache: SettingsInterface | null = null;
    protected readonly directory: string;
    protected existing: boolean | null = null;
    protected readonly logger: Logger;
    protected readonly mutex: Mutex = new Mutex();

    get file(): string {
        return path.join(this.directory, SettingsStore.FILE_NAME);
    }

    constructor({directory, logger}: SettingsStoreConstructorOptionInterface) {
        super();
        this.directory = directory;
        this.logger    = logger;
    }

    /** Whether the settings were saved once (the setup wizard is done). */
    async exists(): Promise<boolean> {
        await this.get();

        return this.existing === true;
    }

    async get(): Promise<SettingsInterface> {
        if (this.cache !== null) {
            return structuredClone(this.cache);
        }

        const raw     = await this.read();
        this.existing = raw !== null;
        this.cache    = SettingsStore.normalize(raw);

        return structuredClone(this.cache);
    }

    async getMeter(id: string): Promise<MeterInterface | null> {
        return (await this.get()).meters.find((meter) => meter.id === id) ?? null;
    }

    protected static normalize(raw: unknown): SettingsInterface {
        const settings   = ObjectMerger.merge(SettingsDefaults.settings(), raw);
        settings.version = SettingsDefaults.VERSION;
        settings.meters  = (Array.isArray(settings.meters) ? settings.meters : []).map((meter) => SettingsDefaults.meter(settings, meter.id, meter.name, meter.kind, meter));

        return settings;
    }

    protected async persist(settings: SettingsInterface): Promise<void> {
        await mkdir(this.directory, {recursive: true});

        let source = '';
        try {
            source = await readFile(this.file, 'utf8');
        }
        catch {
            // first save: the defaults with their comments become the file
        }

        const document = parseDocument(source === '' ? SettingsDefaults.source() : source);
        const first    = isMap(document.contents) ? document.contents.items[0]?.key : null;
        if (source === '' && isScalar(first)) {
            // the header of the defaults describes that file; the description of the version stays
            first.commentBefore = `${SettingsStore.HEADER}\n\n${(first.commentBefore ?? '').split('\n\n').at(-1)}`;
        }
        YAMLDocumentSync.sync(document, settings as unknown as Record<string, unknown>);

        const temporary = `${this.file}.${process.pid}.tmp`;
        await writeFile(temporary, document.toString({lineWidth: 0}), 'utf8');
        await rename(temporary, this.file);
        this.existing = true;
    }

    /** settings.yaml, or settings.json of version 1 which is converted once. */
    protected async read(): Promise<unknown> {
        try {
            return parse(await readFile(this.file, 'utf8')) as unknown;
        }
        catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
                throw new Error(`The settings file ${this.file} cannot be read: ${error instanceof Error ? error.message : String(error)}`, {cause: error});
            }
        }

        const legacy = path.join(this.directory, 'settings.json');
        try {
            await access(legacy);
        }
        catch {
            this.logger.info(`No settings file yet, the setup wizard creates ${this.file}`);

            return null;
        }

        const raw = JSON.parse(await readFile(legacy, 'utf8')) as Record<string, unknown>;
        await this.persist(SettingsStore.normalize(raw));
        await rename(legacy, `${legacy}.migrated`);
        this.logger.info(`Converted ${legacy} to ${this.file}`);

        return parse(await readFile(this.file, 'utf8')) as unknown;
    }

    /** Changes the settings in one step; concurrent updates run one after another. The first update creates the file. */
    async update(change: (settings: SettingsInterface) => void): Promise<SettingsInterface> {
        return this.mutex.run(async () => {
            const settings = await this.get();
            change(settings);
            const normalized = SettingsStore.normalize(settings);
            await this.persist(normalized);
            this.cache = normalized;
            this.emit('change', structuredClone(normalized));

            return structuredClone(normalized);
        });
    }

    /** Puts settings.default.yaml into the config folder as a reference of all values. */
    async writeReference(): Promise<void> {
        try {
            await mkdir(this.directory, {recursive: true});
            await writeFile(path.join(this.directory, SettingsDefaults.FILE_NAME), SettingsDefaults.source(), 'utf8');
        }
        catch (error) {
            this.logger.warn('Could not write the reference of the settings', error);
        }
    }
}
