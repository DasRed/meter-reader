import LogLevelEnum from '@/enum/LogLevelEnum';
import Logger from '@/service/log/Logger';
import ModelCatalog from '@/service/model/ModelCatalog';
import ModelManager from '@/service/model/ModelManager';
import SettingsDefaults from '@/service/settings/SettingsDefaults';
import SettingsStore from '@/service/settings/SettingsStore';
import {mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {afterEach, describe, expect, it} from 'vitest';

describe('ModelManager', () => {
    const directory = mkdtempSync(path.join(tmpdir(), 'meter-reader-models-'));

    afterEach(() => {
        rmSync(directory, {force: true, recursive: true});
    });

    it('keeps the chosen files and the newest older versions per type', async () => {
        const logger  = new Logger(LogLevelEnum.ERROR, 'test');
        const manager = new ModelManager({
            catalog:  new ModelCatalog({token: ''}),
            directory,
            logger,
            settings: new SettingsStore({directory, logger}),
        });
        const files   = ['dig-cont_0700_s3_q.tflite', 'dig-cont_0800_s3_q.tflite', 'dig-cont_0810_s3_q.tflite', 'dig-cont_0900_s3_q.tflite', 'ana-cont_1300_s2.tflite', 'ana-cont_1500_s2_q.tflite'];
        files.forEach((file, index) => {
            writeFileSync(path.join(directory, file), '');
            utimesSync(path.join(directory, file), index, index);
        });

        const models        = SettingsDefaults.settings().models;
        models.keepVersions = 1;
        await manager.prune(models);

        expect(readdirSync(directory).filter((file) => file.endsWith('.tflite')).toSorted()).toEqual([
            'ana-cont_1300_s2.tflite',
            'ana-cont_1500_s2_q.tflite',
            'dig-cont_0810_s3_q.tflite',
            'dig-cont_0900_s3_q.tflite',
        ]);
    });
});
