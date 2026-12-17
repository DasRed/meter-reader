import type MeterSourceInterface from '@/model/meter/MeterSourceInterface';
import {setTimeout as sleep} from 'node:timers/promises';

/** Loads a JPEG snapshot over HTTP, with basic auth, timeout and retries. */
export default class ImageFetcher {
    static async fetch(source: MeterSourceInterface): Promise<Uint8Array> {
        if (source.url === '') {
            throw new Error('No snapshot URL configured');
        }

        let lastError: unknown = null;
        for (let attempt = 0; attempt <= source.retries; attempt++) {
            if (attempt > 0) {
                await sleep(source.retryDelaySeconds * 1000);
            }

            try {
                const bytes = await ImageFetcher.fetchOnce(source);

                return bytes;
            }
            catch (error) {
                lastError = error;
            }
        }

        throw lastError instanceof Error ? lastError : new Error(String(lastError));
    }

    protected static async fetchOnce(source: MeterSourceInterface): Promise<Uint8Array> {
        const headers: Record<string, string> = {};
        if (source.username !== '' || source.password !== '') {
            headers.authorization = `Basic ${Buffer.from(`${source.username}:${source.password}`).toString('base64')}`;
        }

        const response = await fetch(source.url, {cache: 'no-store', headers, signal: AbortSignal.timeout(source.timeoutSeconds * 1000)});
        if (response.ok === false) {
            throw new Error(`The camera answered HTTP ${response.status}`);
        }

        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
            throw new Error('The camera did not send a JPEG image');
        }

        return bytes;
    }
}
