'use server';

import getRuntime from '@/lib/getRuntime';
import redirectWith from '@/lib/redirectWith';

export default async function checkModels(): Promise<void> {
    let updated: string[] = [];
    try {
        updated = await getRuntime().models.checkForUpdates();
    }
    catch (error) {
        redirectWith('/models', {error});
    }

    redirectWith('/models', {saved: updated.length > 0 ? 'updated' : 'checked'});
}
