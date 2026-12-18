'use server';

import formString from '@/lib/formString';
import getRuntime from '@/lib/getRuntime';
import redirectWith from '@/lib/redirectWith';

export default async function setMeterValue(data: FormData): Promise<void> {
    const id       = formString(data, 'meterId');
    const value    = Number(formString(data, 'value').replace(',', '.'));
    const runtime  = getRuntime();
    const meter    = await runtime.settings.getMeter(id);
    const register = meter?.registers.find((entry) => entry.id === formString(data, 'registerId')) ?? meter?.registers[0];

    if (meter === null || register === undefined || formString(data, 'value') === '' || Number.isFinite(value) === false) {
        redirectWith(`/meters/${id}`, {error: new Error('Please enter a number.')}, 'value');
    }

    const reading = runtime.reader.setValue(meter, register.id, value);
    await runtime.mqtt.publishReading(meter, reading, null);

    redirectWith(`/meters/${id}`, {saved: 'value'}, 'value');
}
