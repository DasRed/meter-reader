'use server';

import getRuntime from '@/lib/getRuntime';
import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';
import type PreviewResultInterface from '@/model/preview/PreviewResultInterface';
import MeterLayoutService from '@/service/reading/MeterLayoutService';

// the recognition with the settings of the editor on the picture the editor shows, nothing is stored
export default async function previewLayout(layout: MeterLayoutInterface, picture: string): Promise<PreviewResultInterface> {
    return new MeterLayoutService(getRuntime()).preview(layout, picture);
}
