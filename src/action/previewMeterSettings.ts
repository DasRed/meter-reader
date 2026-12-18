'use server';

import type PreviewSourceEnum from '@/enum/PreviewSourceEnum';
import getRuntime from '@/lib/getRuntime';
import type PreviewResultInterface from '@/model/preview/PreviewResultInterface';
import FormReader from '@/service/form/FormReader';
import MeterFormSections from '@/service/form/MeterFormSections';
import MeterLayoutService from '@/service/reading/MeterLayoutService';

// the live preview of the settings form: the stored meter with the values of the form, nothing is stored
export default async function previewMeterSettings(meterId: string, data: FormData, source: PreviewSourceEnum): Promise<PreviewResultInterface> {
    const runtime = getRuntime();
    const meter   = await runtime.settings.getMeter(meterId);
    if (meter === null) {
        throw new Error(`Unknown meter ${meterId}.`);
    }

    return new MeterLayoutService(runtime).previewSettings(FormReader.apply(meter, data, MeterFormSections.withRegisters(meter)), source);
}
