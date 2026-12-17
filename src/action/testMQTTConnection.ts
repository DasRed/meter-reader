'use server';

import formString from '@/lib/formString';
import getRuntime from '@/lib/getRuntime';
import MQTTConnectionTest from '@/service/mqtt/MQTTConnectionTest';

// tests the broker of a form before it is saved; an empty password uses the stored one
export default async function testMQTTConnection(data: FormData): Promise<string | null> {
    const stored = (await getRuntime().settings.get()).mqtt;

    return MQTTConnectionTest.run({
        clientId: formString(data, 'mqtt.clientId'),
        password: formString(data, 'mqtt.password') === '' ? stored.password : formString(data, 'mqtt.password'),
        url:      formString(data, 'mqtt.url'),
        username: formString(data, 'mqtt.username'),
    });
}
