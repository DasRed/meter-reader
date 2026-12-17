import SettingsStore from '@/service/settings/SettingsStore';
import {existsSync} from 'node:fs';
import path from 'node:path';

/** Whether the config folder holds settings already; without them every page leads to the setup wizard. */
export default class SetupState {
    static done(directory: string): boolean {
        return existsSync(path.join(directory, SettingsStore.FILE_NAME)) || existsSync(path.join(directory, 'settings.json'));
    }
}
