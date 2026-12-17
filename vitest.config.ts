import path from 'node:path';
import {defineConfig} from 'vitest/config';

export default defineConfig({
    resolve: {
        alias: {
            '@': path.resolve(import.meta.dirname, 'src'),
        },
    },
    test:    {
        coverage:    {
            include:  ['src/**/*.ts'],
            provider: 'v8',
        },
        environment: 'node',
        include:     ['test/**/*.test.ts'],
        watch:       false,
    },
});
