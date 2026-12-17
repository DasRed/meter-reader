'use server';

import formString from '@/lib/formString';
import getRuntime from '@/lib/getRuntime';
import redirectWith from '@/lib/redirectWith';

export default async function readMeterNow(data: FormData): Promise<void> {
    const id   = formString(data, 'meterId');
    const back = formString(data, 'back') === '' ? `/meters/${id}` : formString(data, 'back');

    const started = await getRuntime().scheduler.now(id);

    redirectWith(back, started ? {saved: 'read'} : {error: new Error('The meter is being read right now.')});
}
