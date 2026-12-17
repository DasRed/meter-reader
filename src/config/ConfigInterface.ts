import type LogLevelEnum from '@/enum/LogLevelEnum';

export default interface ConfigInterface {
    auth: {
        /** HTTP basic auth for the UI, empty = no login */
        password: string;
        username: string;
    };
    /** Folder with settings, database, models and images; mount it as volume */
    configPath: string;
    log: {
        level: LogLevelEnum;
    };
    models: {
        /** Download missing models of the settings when the server starts */
        downloadOnStart: boolean;
        /** Optional token for the GitHub API, raises the limit of 60 requests per hour */
        githubToken: string;
    };
}
