import ImageFetcher from '@/service/image/ImageFetcher';
import {createServer, type Server} from 'node:http';
import {afterEach, describe, expect, it} from 'vitest';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);

// a camera that answers slowly and remembers how many requests ran at the same time
function camera(): Promise<{maximum: () => number; server: Server; url: string}> {
    let running = 0;
    let maximum = 0;
    const server = createServer((request, response) => {
        running++;
        maximum = Math.max(maximum, running);
        setTimeout(() => {
            running--;
            response.end(JPEG);
        }, 50);
    });

    return new Promise((resolve) => {
        server.listen(0, '127.0.0.1', () => resolve({maximum: () => maximum, server, url: `http://127.0.0.1:${(server.address() as {port: number}).port}/`}));
    });
}

// the source of a meter with the given snapshot address
function source(url: string): {intervalSeconds: number; password: string; retries: number; retryDelaySeconds: number; timeoutSeconds: number; url: string; username: string} {
    return {intervalSeconds: 60, password: '', retries: 0, retryDelaySeconds: 0, timeoutSeconds: 2, url, username: ''};
}

describe('ImageFetcher', () => {
    let server: Server | null = null;

    afterEach(() => {
        server?.close();
        server = null;
    });

    it('asks the same camera one request after the other', async () => {
        const started = await camera();
        server        = started.server;

        const pictures = await Promise.all([ImageFetcher.fetch(source(started.url)), ImageFetcher.fetch(source(started.url)), ImageFetcher.fetch(source(started.url))]);

        expect(pictures.map((picture) => picture.length)).toEqual([4, 4, 4]);
        expect(started.maximum()).toBe(1);
    });

    it('names the network error instead of fetch failed', async () => {
        const started = await camera();
        started.server.close();

        await expect(ImageFetcher.fetch(source(started.url))).rejects.toThrow(/not reachable \(ECONNREFUSED\)/);
    });
});
