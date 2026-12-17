'use server';

import MeterKindEnum from '@/enum/MeterKindEnum';
import formString from '@/lib/formString';
import getRuntime from '@/lib/getRuntime';
import redirectWith from '@/lib/redirectWith';
import SettingsDefaults from '@/service/settings/SettingsDefaults';
import {redirect} from 'next/navigation';

export default async function createMeter(data: FormData): Promise<void> {
    const id   = formString(data, 'id').toLowerCase();
    const name = formString(data, 'name');
    const kind = formString(data, 'kind') as MeterKindEnum;
    const url  = formString(data, 'url');

    try {
        if (/^[a-z0-9][a-z0-9-]{0,39}$/.test(id) === false) {
            throw new Error('The id may only contain a-z, 0-9 and dashes.');
        }
        if (Object.values(MeterKindEnum).includes(kind) === false) {
            throw new Error('Unknown kind of meter.');
        }
        await getRuntime().settings.update((settings) => {
            if (settings.meters.some((meter) => meter.id === id)) {
                throw new Error(`A meter with the id ${id} exists already.`);
            }
            const meter      = SettingsDefaults.meter(settings, id, name === '' ? id : name, kind);
            meter.source.url = url;
            settings.meters.push(meter);
        });
    }
    catch (error) {
        redirectWith('/meters/new', {error});
    }

    redirect(`/meters/${id}/regions?saved=created`);
}
