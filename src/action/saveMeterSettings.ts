'use server';

import formString from '@/lib/formString';
import getRuntime from '@/lib/getRuntime';
import redirectWith from '@/lib/redirectWith';
import FormReader from '@/service/form/FormReader';
import MeterFormSections from '@/service/form/MeterFormSections';
import SettingsDefaults from '@/service/settings/SettingsDefaults';
import {revalidatePath} from 'next/cache';

const REMOVE = 'remove-register:';

// saves the form; the buttons of the registers add or remove one on top of that
export default async function saveMeterSettings(data: FormData): Promise<void> {
    const id      = formString(data, 'meterId');
    const intent  = formString(data, 'intent');
    const runtime = getRuntime();
    let anchor    = '';
    let opened    = '';
    let removed   = '';
    let saved     = 'settings';
    try {
        await runtime.settings.update((settings) => {
            const index = settings.meters.findIndex((meter) => meter.id === id);
            if (index === -1) {
                throw new Error(`Unknown meter ${id}.`);
            }

            const meter = FormReader.apply(settings.meters[index], data, MeterFormSections.withRegisters(settings.meters[index]));
            if (intent === 'add-register') {
                const register = SettingsDefaults.register(settings, meter);
                meter.registers.push(register);
                anchor = `register-${register.id}`;
                opened = register.id;
                saved  = 'register';
            }
            else if (intent.startsWith(REMOVE) && meter.registers.length > 1) {
                removed                   = intent.slice(REMOVE.length);
                meter.registers           = meter.registers.filter((register) => register.id !== removed);
                meter.recognition.regions = meter.recognition.regions.filter((region) => region.register !== removed);
                anchor                    = 'registers';
                saved                     = 'register removed';
            }
            settings.meters[index] = meter;
        });
        if (removed !== '') {
            runtime.history.deleteRegister(id, removed);
        }
    }
    catch (error) {
        redirectWith(`/meters/${id}/settings`, {error});
    }

    revalidatePath('/', 'layout');
    redirectWith(opened === '' ? `/meters/${id}/settings` : `/meters/${id}/settings?register=${opened}`, {saved}, anchor);
}
