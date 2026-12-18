'use server';

import getRuntime from '@/lib/getRuntime';
import redirectWith from '@/lib/redirectWith';
import FormReader from '@/service/form/FormReader';
import SetupFormSections from '@/service/form/SetupFormSections';
import {revalidatePath} from 'next/cache';

// the last step of the wizard: writes settings.yaml, the first time or again
export default async function completeSetup(data: FormData): Promise<void> {
    let meters = 0;
    try {
        const settings = await getRuntime().settings.update((current) => {
            const changed        = FormReader.apply(current, data, SetupFormSections.all());
            current.general      = changed.general;
            current.models       = changed.models;
            current.mqtt         = changed.mqtt;
            // without a broker MQTT stays off, it can be set up later
            current.mqtt.enabled = current.mqtt.enabled && current.mqtt.url !== '';
        });
        meters = settings.meters.length;
    }
    catch (error) {
        redirectWith('/setup', {error});
    }

    revalidatePath('/', 'layout');
    redirectWith(meters === 0 ? '/meters/new' : '/', {saved: meters === 0 ? 'setup' : 'settings'});
}
