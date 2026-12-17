import type MQTTSettingsInterface from '@/model/settings/MQTTSettingsInterface';
import mqtt from 'mqtt';

/** Connects once to a broker with the given settings and disconnects again; nothing is published. */
export default class MQTTConnectionTest {
    /** Returns null when the broker accepted the connection, otherwise the reason. */
    static async run(settings: Pick<MQTTSettingsInterface, 'clientId' | 'password' | 'url' | 'username'>, timeout: number = 10000): Promise<string | null> {
        if (/^(mqtts?|wss?|tcp|ssl):\/\//i.test(settings.url) === false) {
            return 'The broker needs an address like mqtt://host:1883';
        }

        let client: mqtt.MqttClient | null = null;
        try {
            client = await mqtt.connectAsync(settings.url, {
                clientId:        `${settings.clientId === '' ? 'meter-reader' : settings.clientId}-test-${Math.random().toString(16).slice(2, 8)}`,
                connectTimeout:  timeout,
                password:        settings.password === '' ? undefined : settings.password,
                reconnectPeriod: 0,
                username:        settings.username === '' ? undefined : settings.username,
            }, false);

            return null;
        }
        catch (error) {
            return error instanceof Error ? error.message : String(error);
        }
        finally {
            await client?.endAsync(true);
        }
    }
}
