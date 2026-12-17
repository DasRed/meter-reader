import ModelSourceEnum from '@/enum/ModelSourceEnum';
import ModelTypeEnum from '@/enum/ModelTypeEnum';
import type ModelStatusInterface from '@/model/catalog/ModelStatusInterface';
import type ModelSelectionInterface from '@/model/settings/ModelSelectionInterface';
import type ModelSettingsInterface from '@/model/settings/ModelSettingsInterface';
import type Logger from '@/service/log/Logger';
import type ModelCatalog from '@/service/model/ModelCatalog';
import ModelFileName from '@/service/model/ModelFileName';
import Mutex from '@/service/Mutex';
import type SettingsStore from '@/service/settings/SettingsStore';
import TFLiteInterpreter from '@/service/tflite/TFLiteInterpreter';
import {createHash} from 'node:crypto';
import {mkdir, readdir, readFile, rename, stat, unlink, writeFile} from 'node:fs/promises';
import path from 'node:path';

interface ModelManagerConstructorOptionInterface {
    catalog: ModelCatalog;
    directory: string;
    logger: Logger;
    settings: SettingsStore;
}

/** Downloads, keeps and loads the TFLite models; checks the repository for newer versions. */
export default class ModelManager {
    protected readonly catalog: ModelCatalog;
    protected readonly directory: string;
    protected readonly errors: Map<ModelTypeEnum, string> = new Map();
    protected readonly interpreters: Map<string, TFLiteInterpreter> = new Map();
    protected readonly logger: Logger;
    protected readonly mutex: Mutex = new Mutex();
    protected readonly settings: SettingsStore;

    get catalogError(): string | null {
        return this.catalog.error;
    }

    get lastCheck(): Date | null {
        return this.catalog.lastCheck;
    }

    constructor({catalog, directory, logger, settings}: ModelManagerConstructorOptionInterface) {
        this.catalog   = catalog;
        this.directory = directory;
        this.logger    = logger;
        this.settings  = settings;
    }

    /** Looks for newer versions; with auto update on, newer files of the chosen types are installed. Returns the types that were updated. */
    async checkForUpdates(): Promise<ModelTypeEnum[]> {
        const {models} = await this.settings.get();
        await this.catalog.refresh(models.repository, models.branch, models.path);
        this.logger.info(`Model repository checked, ${this.catalog.models.length} files`);

        if (models.autoUpdate === false) {
            return [];
        }

        const updated: ModelTypeEnum[] = [];
        for (const type of Object.values(ModelTypeEnum)) {
            const status = this.status(type, models, false, []);
            if (status.updateAvailable && status.latest !== null && status.pinned === false) {
                await this.select(type, {file: status.latest, pinned: false, source: ModelSourceEnum.CATALOG, url: ''});
                updated.push(type);
                this.logger.info(`Model ${type} updated to ${status.latest}`);
            }
        }

        return updated;
    }

    protected async download(url: string, file: string): Promise<void> {
        this.logger.info(`Downloading model ${file}`);
        const response = await fetch(url, {cache: 'no-store', signal: AbortSignal.timeout(60000)});
        if (response.ok === false) {
            throw new Error(`Download of ${file} failed with HTTP ${response.status}`);
        }

        const bytes = new Uint8Array(await response.arrayBuffer());
        // refuse files the interpreter cannot run, before they replace anything
        TFLiteInterpreter.fromBytes(bytes);

        await mkdir(this.directory, {recursive: true});
        const target    = path.join(this.directory, file);
        const temporary = `${target}.${process.pid}.tmp`;
        await writeFile(temporary, bytes);
        await rename(temporary, target);
    }

    /** Downloads the chosen model of every type that is not on disk yet. */
    async ensureAll(): Promise<void> {
        const {models} = await this.settings.get();
        for (const type of Object.values(ModelTypeEnum)) {
            try {
                await this.ensure(type, models);
                this.errors.delete(type);
            }
            catch (error) {
                this.errors.set(type, error instanceof Error ? error.message : String(error));
                this.logger.warn(`Model ${type} is not available`, error);
            }
        }
    }

    protected async ensure(type: ModelTypeEnum, models: ModelSettingsInterface): Promise<string | null> {
        const selection = models.selections[type];
        const file      = ModelManager.fileOf(selection);
        if (file === null) {
            return null;
        }

        await this.mutex.run(async () => {
            if (await this.exists(file)) {
                return;
            }
            await this.download(ModelManager.urlOf(selection, models), file);
        });

        return file;
    }

    protected async exists(file: string): Promise<boolean> {
        try {
            return (await stat(path.join(this.directory, file))).isFile();
        }
        catch {
            return false;
        }
    }

    /** Local file name of a selection: the repository name, or a name derived from the URL. */
    static fileOf(selection: ModelSelectionInterface): string | null {
        if (selection.source === ModelSourceEnum.URL) {
            if (selection.url === '') {
                return null;
            }
            const base = path.basename(new URL(selection.url).pathname).replace(/[^\w.-]/g, '_').replace(/\.tflite$/i, '');

            return `url-${createHash('sha1').update(selection.url).digest('hex').slice(0, 10)}-${base}.tflite`;
        }

        return selection.file !== null && ModelFileName.isSafe(selection.file) ? selection.file : null;
    }

    /** Interpreter of the chosen model of a type, downloaded if needed. */
    async interpreter(type: ModelTypeEnum): Promise<TFLiteInterpreter> {
        const {models} = await this.settings.get();
        const file     = await this.ensure(type, models);
        if (file === null) {
            throw new Error(`No model chosen for ${type}.`);
        }

        const cached = this.interpreters.get(file);
        if (cached !== undefined) {
            return cached;
        }

        const interpreter = TFLiteInterpreter.fromBytes(new Uint8Array(await readFile(path.join(this.directory, file))));
        this.interpreters.set(file, interpreter);

        return interpreter;
    }

    /** Model files on disk with their time of change, newest first. */
    protected async installed(): Promise<{file: string; time: number}[]> {
        let files: string[] = [];
        try {
            files = await readdir(this.directory);
        }
        catch {
            return [];
        }

        const entries = await Promise.all(files.filter((file) => file.endsWith('.tflite')).map(async (file) => {
            try {
                return {file, time: (await stat(path.join(this.directory, file))).mtimeMs};
            }
            catch {
                return null;
            }
        }));

        return entries.filter((entry) => entry !== null).toSorted((a, b) => b.time - a.time);
    }

    /** Group of a file for keeping older versions: its type, or "url" for own files. */
    protected static groupOf(file: string): string {
        return ModelFileName.typeOf(file) ?? 'url';
    }

    /** Removes downloaded files that no type uses, except the newest older versions of every type. */
    async prune(models: ModelSettingsInterface): Promise<void> {
        const selected = Object.values(models.selections).map((entry) => ModelManager.fileOf(entry)).filter((entry): entry is string => entry !== null);
        const kept     = new Map<string, number>();

        for (const {file} of await this.installed()) {
            if (selected.includes(file)) {
                continue;
            }

            const group = ModelManager.groupOf(file);
            const count = kept.get(group) ?? 0;
            if (count < models.keepVersions) {
                kept.set(group, count + 1);
                continue;
            }

            try {
                await unlink(path.join(this.directory, file));
                this.interpreters.delete(file);
                this.logger.info(`Removed older model ${file}`);
            }
            catch (error) {
                this.logger.warn(`Could not remove model ${file}`, error);
            }
        }
    }

    /** Chooses another file or URL for a type and installs it; older files are kept as set in keepVersions. */
    async select(type: ModelTypeEnum, selection: ModelSelectionInterface): Promise<void> {
        const {models} = await this.settings.get();
        const file     = ModelManager.fileOf(selection);
        if (file === null) {
            throw new Error('The model selection is empty or invalid.');
        }
        if (selection.source === ModelSourceEnum.CATALOG && selection.pinned) {
            // the newest version is never pinned, so later versions still arrive
            const latest     = this.catalog.latest(type, ModelFileName.parse(file)?.quantized ?? null);
            selection.pinned = latest === null || latest.file !== file;
        }

        await this.mutex.run(async () => {
            if (await this.exists(file) === false) {
                await this.download(ModelManager.urlOf(selection, models), file);
            }
        });

        const settings = await this.settings.update((current) => {
            current.models.selections[type] = {...selection};
        });
        this.errors.delete(type);

        await this.prune(settings.models);
    }

    protected status(type: ModelTypeEnum, models: ModelSettingsInterface, used: boolean, installed: string[]): ModelStatusInterface {
        const selection = models.selections[type];
        const file      = ModelManager.fileOf(selection);
        const info      = file === null || selection.source === ModelSourceEnum.URL ? null : ModelFileName.parse(file);
        const latest    = selection.source === ModelSourceEnum.CATALOG ? this.catalog.latest(type, info?.quantized ?? null) : null;
        const loaded    = file === null ? undefined : this.interpreters.get(file);

        const repository = this.catalog.ofType(type).map((entry) => entry.file);
        const local      = installed.filter((entry) => ModelFileName.typeOf(entry) === type && entry !== file);
        const available  = [...new Set([...repository, ...local])].toSorted((a, b) => (ModelFileName.parse(b)?.version ?? 0) - (ModelFileName.parse(a)?.version ?? 0));

        return {
            available,
            error:           this.errors.get(type) ?? null,
            file,
            installed:       false,
            installedOther:  local,
            latest:          latest?.file ?? null,
            pinned:          selection.pinned,
            shape:           loaded === undefined ? null : loaded.inputShape.slice(1, 3).join('x'),
            size:            null,
            source:          selection.source,
            type,
            updateAvailable: latest !== null && (info === null || latest.version > info.version),
            url:             selection.url,
            used,
            version:         info?.version ?? null,
        };
    }

    async statuses(usedTypes: ModelTypeEnum[]): Promise<ModelStatusInterface[]> {
        const {models}  = await this.settings.get();
        const installed = (await this.installed()).map((entry) => entry.file);

        return Promise.all(Object.values(ModelTypeEnum).map(async (type) => {
            const status = this.status(type, models, usedTypes.includes(type), installed);
            if (status.file !== null) {
                try {
                    const info       = await stat(path.join(this.directory, status.file));
                    status.installed = info.isFile();
                    status.size      = info.size;
                }
                catch {
                    status.installed = false;
                }
            }

            return status;
        }));
    }

    protected static urlOf(selection: ModelSelectionInterface, models: ModelSettingsInterface): string {
        if (selection.source === ModelSourceEnum.URL) {
            return selection.url;
        }

        const folder = models.path.split('/').filter((part) => part !== '').map(encodeURIComponent).join('/');

        return `https://raw.githubusercontent.com/${models.repository}/${encodeURIComponent(models.branch)}/${folder}/${encodeURIComponent(selection.file ?? '')}`;
    }
}
