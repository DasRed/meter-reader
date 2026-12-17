import type ConfigInterface from '@/config/ConfigInterface';
import type MeterInterface from '@/model/meter/MeterInterface';
import type ReadingOutcomeInterface from '@/model/reading/ReadingOutcomeInterface';
import type SettingsInterface from '@/model/settings/SettingsInterface';
import HistoryStore from '@/service/history/HistoryStore';
import ImageFetcher from '@/service/image/ImageFetcher';
import ImageFiles from '@/service/image/ImageFiles';
import Logger from '@/service/log/Logger';
import ModelCatalog from '@/service/model/ModelCatalog';
import ModelManager from '@/service/model/ModelManager';
import MQTTPublisher from '@/service/mqtt/MQTTPublisher';
import MeterReader from '@/service/reading/MeterReader';
import Scheduler from '@/service/runtime/Scheduler';
import SettingsStore from '@/service/settings/SettingsStore';
import path from 'node:path';

const MAINTENANCE_INTERVAL = 60 * 60 * 1000;
const SNAPSHOT_LIFETIME    = 10 * 60 * 1000;

/** Everything that runs in the background: settings, history, models, MQTT and the schedule. One instance per process. */
export default class Runtime {
    readonly config: ConfigInterface;
    readonly history: HistoryStore;
    readonly images: ImageFiles;
    readonly logger: Logger;
    readonly models: ModelManager;
    readonly mqtt: MQTTPublisher;
    readonly reader: MeterReader;
    readonly scheduler: Scheduler;
    readonly settings: SettingsStore;
    protected readonly snapshots: Map<string, {bytes: Uint8Array; time: number}> = new Map();
    protected started = false;
    readonly version: string;

    constructor(config: ConfigInterface, version: string) {
        this.config    = config;
        this.version   = version;
        this.logger    = new Logger(config.log.level, 'meter-reader');
        this.settings  = new SettingsStore({
            directory: config.configPath,
            logger:    this.logger.child('settings'),
        });
        this.history   = new HistoryStore(config.configPath);
        this.images    = new ImageFiles(config.configPath);
        this.models    = new ModelManager({
            catalog:   new ModelCatalog({token: config.models.githubToken}),
            directory: path.join(config.configPath, 'models'),
            logger:    this.logger.child('models'),
            settings:  this.settings,
        });
        this.reader    = new MeterReader({history: this.history, images: this.images, logger: this.logger.child('reader'), models: this.models});
        this.mqtt      = new MQTTPublisher({
            history:       this.history,
            logger:        this.logger.child('mqtt'),
            onReadCommand: (meterId) => void this.scheduler.now(meterId),
            version,
        });
        this.scheduler = new Scheduler({logger: this.logger.child('scheduler'), run: (meterId) => this.readAndPublish(meterId)});
    }

    async deleteMeter(meterId: string): Promise<void> {
        await this.settings.update((settings) => {
            settings.meters = settings.meters.filter((meter) => meter.id !== meterId);
        });
        this.history.deleteMeter(meterId);
        await this.images.deleteMeter(meterId);
        this.snapshots.delete(meterId);
    }

    protected async maintain(): Promise<void> {
        const settings = await this.settings.get();
        const limit    = new Date(Date.now() - settings.general.historyDays * 24 * 60 * 60 * 1000).toISOString();
        for (const image of this.history.deleteOlderThan(limit)) {
            for (const meter of settings.meters) {
                await this.images.deleteReading(meter.id, image);
            }
        }

        await this.models.prune(settings.models);

        const lastCheck = this.models.lastCheck?.getTime() ?? 0;
        if (Date.now() - lastCheck >= settings.models.checkIntervalHours * 60 * 60 * 1000) {
            try {
                await this.models.checkForUpdates();
            }
            catch (error) {
                this.logger.warn('Checking the model repository failed', error);
            }
        }
    }

    protected async pruneImages(meter: MeterInterface, keep: number): Promise<void> {
        for (const image of this.history.imagesBeyond(meter.id, keep)) {
            await this.images.deleteReading(meter.id, image);
            this.history.removeImageReference(image);
        }
    }

    async readAndPublish(meterId: string): Promise<void> {
        const outcome = await this.readMeter(meterId);
        if (outcome === null) {
            return;
        }

        const meter = await this.settings.getMeter(meterId);
        if (meter !== null) {
            await this.mqtt.publishReading(meter, outcome.reading, outcome.processedJPEG);
        }
    }

    async readMeter(meterId: string): Promise<ReadingOutcomeInterface | null> {
        const settings = await this.settings.get();
        const meter    = settings.meters.find((entry) => entry.id === meterId);
        if (meter === undefined) {
            return null;
        }

        const outcome = await this.reader.read(meter);
        await this.pruneImages(meter, settings.general.imagesKept);

        return outcome;
    }

    /** Plans the meters, or stops all plans while the scheduler is off. */
    protected schedule(settings: SettingsInterface): void {
        if (settings.general.schedulerEnabled) {
            this.scheduler.apply(settings.meters);
        }
        else {
            this.scheduler.stop();
        }
    }

    /** Camera picture for the editors; kept a while so that trying settings does not fire the flash every time. */
    async snapshot(meter: MeterInterface, refresh: boolean): Promise<Uint8Array> {
        const cached = this.snapshots.get(meter.id);
        if (refresh === false && cached !== undefined && Date.now() - cached.time < SNAPSHOT_LIFETIME) {
            return cached.bytes;
        }

        // one more attempt after a short pause: the camera may just be busy with another reading
        const bytes = await ImageFetcher.fetch({...meter.source, retries: Math.min(meter.source.retries, 1), retryDelaySeconds: Math.min(meter.source.retryDelaySeconds, 2)});
        this.snapshots.set(meter.id, {bytes, time: Date.now()});

        return bytes;
    }

    async start(): Promise<void> {
        if (this.started) {
            return;
        }
        this.started = true;

        await this.settings.writeReference();
        const settings = await this.settings.get();
        this.logger.info(`meter-reader ${this.version} started, config folder ${this.config.configPath}, ${settings.meters.length} meter(s)`);

        this.settings.on('change', (changed: SettingsInterface) => {
            void this.mqtt.configure(changed);
            this.schedule(changed);
        });

        await this.mqtt.configure(settings);
        this.schedule(settings);
        if (settings.general.schedulerEnabled === false) {
            this.logger.warn('The scheduler is off, meters are only read on request');
        }

        if (this.config.models.downloadOnStart) {
            void this.models.ensureAll();
        }

        const maintenance = setInterval(() => void this.maintain(), MAINTENANCE_INTERVAL);
        maintenance.unref();
        setTimeout(() => void this.maintain(), 15000).unref();
    }
}
