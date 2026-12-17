import type {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
    // no generated AGENTS.md
    agentRules:                false,
    experimental:              {
        agentUpgrade:  false,
        // reference images for the alignment are sent as data URLs through server actions
        serverActions: {
            bodySizeLimit: '4mb',
        },
    },
    // the UI is private: never indexed, never framed
    async headers() {
        return [{
            headers: [
                {key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=()'},
                {key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'},
                {key: 'X-Content-Type-Options', value: 'nosniff'},
                {key: 'X-Frame-Options', value: 'DENY'},
                {key: 'X-Robots-Tag', value: 'noindex, nofollow'},
            ],
            source:  '/:path*',
        }];
    },
    images:                    {
        unoptimized: true,
    },
    // the image only needs the traced server (.next/standalone), no npm install inside the image
    output:                    'standalone',
    // only build tools, never loaded at runtime; @swc/helpers stays, next needs it at runtime
    outputFileTracingExcludes: {
        '*': ['./*.md', './docs/**', './node_modules/@swc/core*/**', './node_modules/@parcel/**', './node_modules/@img/**', './node_modules/sharp/**', './node_modules/@emnapi/**', './node_modules/@tailwindcss/**', './node_modules/lightningcss*/**'],
    },
    // read at runtime: the defaults and the description of all settings
    outputFileTracingIncludes: {
        '/*': ['./settings.default.yaml'],
    },
    poweredByHeader:           false,
    reactStrictMode:           true,
    typescript:                {
        // type checking runs separately via `npm run typecheck` (TypeScript 7)
        ignoreBuildErrors: true,
    },
};

export default withNextIntl(nextConfig);
