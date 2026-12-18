import type MeterInterface from '@/model/meter/MeterInterface';
import type MQTTStatusInterface from '@/model/MQTTStatusInterface';
import type ReadingInterface from '@/model/reading/ReadingInterface';
import type MQTTSettingsInterface from '@/model/settings/MQTTSettingsInterface';
import type SettingsInterface from '@/model/settings/SettingsInterface';
import type HistoryStore from '@/service/history/HistoryStore';
import type Logger from '@/service/log/Logger';
import HomeAssistantDiscovery from '@/service/mqtt/HomeAssistantDiscovery';
import MeterDecimals from '@/service/reading/MeterDecimals';
import mqtt, {type MqttClient} from 'mqtt';

interface MQTTPublisherConstructorOptionInterface {
    history: HistoryStore;
    logger: Logger;
    onReadCommand: (meterId: string) => void;
    version: string;
}

const PUBLISHED_KEY = 'mqtt.discoveryTopics';

/**
 * Connection to the broker, Home Assistant discovery and the states of the meters. Discovery, values and states are
 * retained (states as configured), so Home Assistant has them after a restart; they are sent again when Home
 * Assistant reports online. Entities that are gone get an empty retained config and disappear.
 */
export default class MQTTPublisher {
    protected client: MqttClient | null = null;
    protected readonly history: HistoryStore;
    protected lastError: string | null = null;
    protected readonly logger: Logger;
    protected readonly onReadCommand: (meterId: string) => void;
    protected settings: SettingsInterface | null = null;
    protected signature = '';
    protected readonly version: string;

    get status(): MQTTStatusInterface {
        return {
            connected: this.client?.connected ?? false,
            enabled:   this.settings?.mqtt.enabled ?? false,
            error:     this.lastError,
            url:       this.settings?.mqtt.url ?? '',
        };
    }

    constructor({history, logger, onReadCommand, version}: MQTTPublisherConstructorOptionInterface) {
        this.history       = history;
        this.logger        = logger;
        this.onReadCommand = onReadCommand;
        this.version       = version;
    }

    /** Applies new settings: reconnects if the connection changed, otherwise only sends the discovery again. */
    async configure(settings: SettingsInterface): Promise<void> {
        this.settings   = settings;
        const signature = JSON.stringify([settings.mqtt.enabled, settings.mqtt.url, settings.mqtt.username, settings.mqtt.password, settings.mqtt.clientId, settings.mqtt.baseTopic]);

        if (signature !== this.signature) {
            this.signature = signature;
            await this.disconnect();
            if (settings.mqtt.enabled && settings.mqtt.url !== '') {
                this.connect(settings.mqtt);
            }

            return;
        }

        if (this.client?.connected === true) {
            await this.publishDiscovery();
        }
    }

    protected connect(settings: MQTTSettingsInterface): void {
        this.lastError = null;
        this.client    = mqtt.connect(settings.url, {
            clientId:        settings.clientId,
            password:        settings.password === '' ? undefined : settings.password,
            reconnectPeriod: 5000,
            username:        settings.username === '' ? undefined : settings.username,
            will:            {payload: Buffer.from('offline'), qos: 1, retain: true, topic: HomeAssistantDiscovery.availabilityTopic(settings)},
        });

        this.client.on('connect', () => void this.handleConnect());
        this.client.on('message', (topic, payload) => void this.handleMessage(topic, payload.toString()));
        this.client.on('error', (error) => {
            this.lastError = error.message;
            this.logger.warn('MQTT error', error);
        });
        this.client.on('offline', () => this.logger.warn('MQTT is offline, reconnecting'));
    }

    async disconnect(): Promise<void> {
        const client = this.client;
        this.client  = null;
        if (client === null) {
            return;
        }

        try {
            if (client.connected && this.settings !== null) {
                await client.publishAsync(HomeAssistantDiscovery.availabilityTopic(this.settings.mqtt), 'offline', {qos: 1, retain: true});
            }
            await client.endAsync(true);
        }
        catch (error) {
            this.logger.warn('Could not disconnect from MQTT cleanly', error);
        }
    }

    protected async handleConnect(): Promise<void> {
        if (this.client === null || this.settings === null) {
            return;
        }

        this.lastError = null;
        this.logger.info(`MQTT connected to ${this.settings.mqtt.url}`);

        try {
            await this.client.publishAsync(HomeAssistantDiscovery.availabilityTopic(this.settings.mqtt), 'online', {qos: 1, retain: true});
            await this.client.subscribeAsync([this.settings.mqtt.statusTopic, `${this.settings.mqtt.baseTopic}/+/read`]);
            await this.publishDiscovery();
        }
        catch (error) {
            this.logger.warn('Could not announce availability and discovery', error);
        }
    }

    protected async handleMessage(topic: string, payload: string): Promise<void> {
        const settings = this.settings;
        if (settings === null) {
            return;
        }

        if (topic === settings.mqtt.statusTopic) {
            if (payload === 'online') {
                this.logger.info('Home Assistant is online, sending discovery again');
                await this.publishDiscovery();
            }

            return;
        }

        const meter = settings.meters.find((entry) => topic === HomeAssistantDiscovery.commandTopic(settings.mqtt, entry));
        if (meter !== undefined) {
            this.logger.info(`${meter.id}: reading requested via MQTT`);
            this.onReadCommand(meter.id);
        }
    }

    /** Sends the discovery of all meters and removes entities that are not configured anymore. */
    async publishDiscovery(): Promise<void> {
        if (this.client?.connected !== true || this.settings === null) {
            return;
        }

        const {meters, mqtt: settings} = this.settings;
        const topics: string[]         = [];

        if (settings.discoveryEnabled) {
            for (const meter of meters.filter((entry) => entry.homeAssistant.enabled)) {
                for (const message of HomeAssistantDiscovery.messages(settings, meter, this.version)) {
                    await this.client.publishAsync(message.topic, JSON.stringify(message.payload), {qos: 1, retain: true});
                    topics.push(message.topic);
                }

                for (const register of meter.registers) {
                    const state = this.history.getState(meter.id, register.id);
                    if (state !== null) {
                        await this.client.publishAsync(HomeAssistantDiscovery.valueTopic(settings, meter, register), state.value.toFixed(MeterDecimals.of(meter, register)), {qos: 1, retain: true});
                    }
                }
            }
        }

        const previous = this.history.readValue<string[]>(PUBLISHED_KEY, []);
        for (const topic of previous.filter((entry) => topics.includes(entry) === false)) {
            await this.client.publishAsync(topic, '', {qos: 1, retain: true});
        }
        this.history.writeValue(PUBLISHED_KEY, topics);
    }

    /** An error key with its values as one line for Home Assistant, null without error. */
    protected static message(error: string | null, values: Record<string, string>): string | null {
        if (error === null) {
            return null;
        }

        return Object.keys(values).length === 0 ? error : `${error}: ${Object.entries(values).map(([key, value]) => `${key}=${value}`).join(', ')}`;
    }

    async publishReading(meter: MeterInterface, reading: ReadingInterface, image: Uint8Array | null): Promise<void> {
        if (this.client?.connected !== true || this.settings === null || meter.homeAssistant.enabled === false) {
            return;
        }

        const settings = this.settings.mqtt;
        try {
            const errors: string[] = [];
            for (const result of reading.registers) {
                const register = meter.registers.find((entry) => entry.id === result.registerId);
                if (register === undefined) {
                    continue;
                }

                const decimals = MeterDecimals.of(meter, register);
                const error    = MQTTPublisher.message(result.error, result.errorValues) ?? MQTTPublisher.message(reading.error, reading.errorValues);
                if (result.error !== null) {
                    errors.push(meter.registers.length > 1 ? `${register.name === '' ? register.id : register.name}: ${error}` : String(error));
                }
                if (result.value !== null) {
                    await this.client.publishAsync(HomeAssistantDiscovery.valueTopic(settings, meter, register), result.value.toFixed(decimals), {qos: 1, retain: true});
                }
                await this.client.publishAsync(HomeAssistantDiscovery.registerStateTopic(settings, meter, register), JSON.stringify({
                    message:    error ?? 'no error',
                    rate:       result.rate === null ? null : Number(result.rate.toFixed(decimals + 2)),
                    recognized: result.recognized,
                    status:     result.status,
                    text:       result.text,
                    time:       reading.time,
                    value:      result.value,
                }), {qos: 1, retain: settings.retain});
            }

            const error = MQTTPublisher.message(reading.error, reading.errorValues);
            await this.client.publishAsync(HomeAssistantDiscovery.stateTopic(settings, meter), JSON.stringify({
                message: error ?? (errors.length === 0 ? 'no error' : errors.join('; ')),
                status:  reading.status,
                time:    reading.time,
            }), {qos: 1, retain: settings.retain});

            if (image !== null && meter.homeAssistant.publishImage) {
                await this.client.publishAsync(HomeAssistantDiscovery.imageTopic(settings, meter), Buffer.from(image), {qos: 0, retain: settings.retain});
            }
        }
        catch (error) {
            this.logger.warn(`${meter.id}: could not publish via MQTT`, error);
        }
    }
}
