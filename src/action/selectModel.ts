'use server';

import ModelSourceEnum from '@/enum/ModelSourceEnum';
import ModelTypeEnum from '@/enum/ModelTypeEnum';
import formString from '@/lib/formString';
import getRuntime from '@/lib/getRuntime';
import redirectWith from '@/lib/redirectWith';
import ModelFileName from '@/service/model/ModelFileName';

// a file of the repository (also "latest" for the update button) or an own URL
export default async function selectModel(data: FormData): Promise<void> {
    const type   = formString(data, 'type') as ModelTypeEnum;
    const source = formString(data, 'source') as ModelSourceEnum;
    const file   = formString(data, 'file');
    const url    = formString(data, 'url');

    try {
        if (Object.values(ModelTypeEnum).includes(type) === false) {
            throw new Error('Unknown model type.');
        }
        if (source === ModelSourceEnum.URL) {
            if (/^https?:\/\//i.test(url) === false) {
                throw new Error('Please enter an http(s) URL.');
            }
            await getRuntime().models.select(type, {file: null, pinned: false, source, url});
        }
        else {
            if (ModelFileName.isSafe(file) === false || ModelFileName.typeOf(file) !== type) {
                throw new Error(`${file} is no model of the type ${type}.`);
            }
            // chosen by hand: pinned, unless it is the newest version
            await getRuntime().models.select(type, {file, pinned: true, source: ModelSourceEnum.CATALOG, url: ''});
        }
    }
    catch (error) {
        redirectWith('/models', {error}, type);
    }

    redirectWith('/models', {saved: 'model'}, type);
}
