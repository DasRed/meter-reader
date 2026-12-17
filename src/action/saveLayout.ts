'use server';

import getRuntime from '@/lib/getRuntime';
import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';
import MeterLayoutService from '@/service/reading/MeterLayoutService';
import {revalidatePath} from 'next/cache';

// returns an error message, null when saved
export default async function saveLayout(layout: MeterLayoutInterface): Promise<string | null> {
    try {
        await new MeterLayoutService(getRuntime()).save(layout);
    }
    catch (error) {
        return error instanceof Error ? error.message : String(error);
    }
    revalidatePath(`/meters/${layout.meterId}`, 'layout');

    return null;
}
