'use server';

import getRuntime from '@/lib/getRuntime';
import redirectWith from '@/lib/redirectWith';

export default async function republishDiscovery(): Promise<void> {
    try {
        await getRuntime().mqtt.publishDiscovery();
    }
    catch (error) {
        redirectWith('/mqtt', {error});
    }

    redirectWith('/mqtt', {saved: 'discovery'});
}
