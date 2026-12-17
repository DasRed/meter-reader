import MQTTConnectionTest from '@/service/mqtt/MQTTConnectionTest';
import {createServer, type Server} from 'node:net';
import {afterEach, describe, expect, it} from 'vitest';

// a broker that answers every CONNECT with the given return code
function broker(returnCode: number): Promise<{port: number; server: Server}> {
    const server = createServer((socket) => {
        socket.once('data', () => socket.write(Buffer.from([0x20, 0x02, 0x00, returnCode])));
        socket.on('error', () => undefined);
    });

    return new Promise((resolve) => {
        server.listen(0, '127.0.0.1', () => resolve({port: (server.address() as {port: number}).port, server}));
    });
}

// the MQTT settings the test needs, with the given broker
function settings(url: string): {clientId: string; password: string; url: string; username: string} {
    return {clientId: 'meter-reader', password: 'secret', url, username: 'user'};
}

describe('MQTTConnectionTest', () => {
    let server: Server | null = null;

    afterEach(() => {
        server?.close();
        server = null;
    });

    it('reports success when the broker accepts', async () => {
        const started = await broker(0);
        server        = started.server;

        expect(await MQTTConnectionTest.run(settings(`mqtt://127.0.0.1:${started.port}`))).toBeNull();
    });

    it('reports the reason when the broker refuses the login', async () => {
        const started = await broker(5);
        server        = started.server;

        expect(await MQTTConnectionTest.run(settings(`mqtt://127.0.0.1:${started.port}`))).toMatch(/not authorized/i);
    });

    it('reports a broker that is not there', async () => {
        const started = await broker(0);
        started.server.close();

        expect(await MQTTConnectionTest.run(settings(`mqtt://127.0.0.1:${started.port}`), 3000)).toMatch(/ECONNREFUSED|closed/i);
    });

    it('refuses addresses without a protocol', async () => {
        expect(await MQTTConnectionTest.run(settings('broker:1883'))).toMatch(/mqtt:\/\//);
    });
});
