'use server';

import formString from '@/lib/formString';
import getRuntime from '@/lib/getRuntime';
import redirectWith from '@/lib/redirectWith';

// removes the chosen readings with their pictures from the history; Home Assistant gets nothing
export default async function deleteReadings(data: FormData): Promise<void> {
    const id      = formString(data, 'meterId');
    const ids     = data.getAll('readingId').map(Number).filter((value) => Number.isInteger(value) && value > 0);
    const runtime = getRuntime();
    const back    = `/meters/${id}?page=${Number(formString(data, 'page')) || 1}&size=${Number(formString(data, 'size')) || 25}`;
    if (ids.length === 0) {
        redirectWith(back, {error: new Error('Please choose at least one reading.')}, 'readings');
    }

    for (const image of runtime.history.deleteReadings(id, ids)) {
        await runtime.images.deleteReading(id, image);
    }

    redirectWith(back, {saved: 'readings deleted'}, 'readings');
}
