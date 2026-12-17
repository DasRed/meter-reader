'use server';

import formString from '@/lib/formString';
import getRuntime from '@/lib/getRuntime';
import redirectWith from '@/lib/redirectWith';
import FormReader from '@/service/form/FormReader';
import MeterFormSections from '@/service/form/MeterFormSections';
import {revalidatePath} from 'next/cache';

export default async function saveMeterSettings(data: FormData): Promise<void> {
    const id = formString(data, 'meterId');
    try {
        await getRuntime().settings.update((settings) => {
            const index = settings.meters.findIndex((meter) => meter.id === id);
            if (index === -1) {
                throw new Error(`Unknown meter ${id}.`);
            }
            settings.meters[index] = FormReader.apply(settings.meters[index], data, MeterFormSections.all());
        });
    }
    catch (error) {
        redirectWith(`/meters/${id}/settings`, {error});
    }

    revalidatePath('/', 'layout');
    redirectWith(`/meters/${id}/settings`, {saved: 'settings'});
}
