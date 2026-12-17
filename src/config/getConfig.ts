import type ConfigInterface from '@/config/ConfigInterface';
import env from '@/config/env';
import LogLevelEnum from '@/enum/LogLevelEnum';
import path from 'node:path';

function readLogLevel(): LogLevelEnum {
    const value = env('METER_READER_LOG_LEVEL', LogLevelEnum.INFO as string).toLowerCase();
    if (Object.values(LogLevelEnum).includes(value as LogLevelEnum) === false) {
        throw new Error(`Environment variable METER_READER_LOG_LEVEL must be one of ${Object.values(LogLevelEnum).join(', ')}, got "${value}".`);
    }

    return value as LogLevelEnum;
}

// read on first use and not at import, so `next build` runs without the environment of production
let config: ConfigInterface | null = null;

export default function getConfig(): ConfigInterface {
    config ??= {
        auth:       {
            password: env('METER_READER_AUTH_PASSWORD', ''),
            username: env('METER_READER_AUTH_USERNAME', 'admin'),
        },
        configPath: path.resolve(env('METER_READER_CONFIG_PATH', './config')),
        log:        {
            level: readLogLevel(),
        },
        models:     {
            downloadOnStart: env('METER_READER_MODELS_DOWNLOAD_ON_START', true),
            githubToken:     env('METER_READER_GITHUB_TOKEN', ''),
        },
    };

    return config;
}
