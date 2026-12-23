'use server';

import getRuntime from '@/lib/getRuntime';
import MeterLayoutService from '@/service/reading/MeterLayoutService';

// the camera picture for the editor as JPEG data URL; time is set when the camera did not answer and an older picture is used
export default async function loadEditorPicture(meterId: string, refresh: boolean): Promise<{error: string | null; image: string; time: string | null}> {
    try {
        return {error: null, ...await new MeterLayoutService(getRuntime()).editorPicture(meterId, refresh)};
    }
    catch (error) {
        return {error: error instanceof Error ? error.message : String(error), image: '', time: null};
    }
}
