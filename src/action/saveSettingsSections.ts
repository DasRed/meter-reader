'use server';

import formString from '@/lib/formString';
import getRuntime from '@/lib/getRuntime';
import redirectWith from '@/lib/redirectWith';
import FormReader from '@/service/form/FormReader';
import SettingsFormSections from '@/service/form/SettingsFormSections';
import {revalidatePath} from 'next/cache';

const FORMS = {
    general: {back: '/system', sections: SettingsFormSections.general()},
    models:  {back: '/models', sections: SettingsFormSections.models()},
    mqtt:    {back: '/mqtt', sections: SettingsFormSections.mqtt()},
} as const;

// general, model and MQTT settings; the hidden field form says which
export default async function saveSettingsSections(data: FormData): Promise<void> {
    const form = FORMS[formString(data, 'form') as keyof typeof FORMS] as (typeof FORMS)[keyof typeof FORMS] | undefined;
    if (form === undefined) {
        redirectWith('/', {error: new Error('Unknown form.')});
    }

    try {
        await getRuntime().settings.update((settings) => {
            const changed     = FormReader.apply(settings, data, form.sections);
            settings.general  = changed.general;
            settings.models   = changed.models;
            settings.mqtt     = changed.mqtt;
        });
    }
    catch (error) {
        redirectWith(form.back, {error});
    }

    revalidatePath('/', 'layout');
    redirectWith(form.back, {saved: 'settings'});
}
