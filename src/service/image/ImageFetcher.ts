import type MeterSourceInterface from '@/model/meter/MeterSourceInterface';
import {setTimeout as sleep} from 'node:timers/promises';

/**
 * Loads a JPEG snapshot over HTTP, with basic auth, timeout and retries. An ESP32-CAM serves only one client at a
 * time, so requests to the same address wait for each other instead of running into a refused connection.
 */
export default class ImageFetcher {
    static readonly queues: Map<string, Promise<unknown>> = new Map();

    /** The reason of a failed request in words: fetch only says "fetch failed", the cause names the network error. */
    static describe(error: unknown): string {
        if (error instanceof Error === false) {
            return String(error);
        }
        if (error.name === 'TimeoutError') {
            return 'The camera did not answer in time';
        }

        const cause = error.cause;
        if (cause instanceof Error) {
            const code = (cause as Error & {code?: string}).code;

            return `The camera is not reachable (${code ?? cause.message})`;
        }

        return error.message;
    }

    static async fetch(source: MeterSourceInterface): Promise<Uint8Array> {
        const previous = ImageFetcher.queues.get(source.url) ?? Promise.resolve();
        const current  = previous.catch(() => undefined).then(async () => ImageFetcher.fetchWithRetries(source));
        ImageFetcher.queues.set(source.url, current);
        try {
            const bytes = await current;

            return bytes;
        }
        finally {
            if (ImageFetcher.queues.get(source.url) === current) {
                ImageFetcher.queues.delete(source.url);
            }
        }
    }

    protected static async fetchWithRetries(source: MeterSourceInterface): Promise<Uint8Array> {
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

        throw new Error(ImageFetcher.describe(lastError), {cause: lastError});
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
