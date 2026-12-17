'use server';

import formString from '@/lib/formString';
import getRuntime from '@/lib/getRuntime';
import redirectWith from '@/lib/redirectWith';

export default async function setMeterValue(data: FormData): Promise<void> {
    const id      = formString(data, 'meterId');
    const value   = Number(formString(data, 'value').replace(',', '.'));
    const runtime = getRuntime();
    const meter   = await runtime.settings.getMeter(id);

    if (meter === null || formString(data, 'value') === '' || Number.isFinite(value) === false) {
        redirectWith(`/meters/${id}`, {error: new Error('Please enter a number.')}, 'value');
    }

    const reading = runtime.reader.setValue(meter, value);
    await runtime.mqtt.publishReading(meter, reading, null);

    redirectWith(`/meters/${id}`, {saved: 'value'}, 'value');
}
