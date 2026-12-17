'use server';

import getRuntime from '@/lib/getRuntime';
import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';
import type PreviewResultInterface from '@/model/preview/PreviewResultInterface';
import MeterLayoutService from '@/service/reading/MeterLayoutService';

// the picture and the recognition with the settings of the editor, nothing is stored
export default async function previewLayout(layout: MeterLayoutInterface, refresh: boolean): Promise<PreviewResultInterface> {
    return new MeterLayoutService(getRuntime()).preview(layout, refresh);
}
