'use server';

import formString from '@/lib/formString';
import getRuntime from '@/lib/getRuntime';
import redirectWith from '@/lib/redirectWith';

export default async function deleteMeter(data: FormData): Promise<void> {
    await getRuntime().deleteMeter(formString(data, 'meterId'));

    redirectWith('/', {saved: 'deleted'});
}
