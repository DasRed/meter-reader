'use server';

import getRuntime from '@/lib/getRuntime';
import type PreviewResultInterface from '@/model/preview/PreviewResultInterface';
import MeterLayoutService from '@/service/reading/MeterLayoutService';

// the camera picture of a snapshot URL while a new meter is created
export default async function previewSnapshot(url: string): Promise<PreviewResultInterface> {
    return new MeterLayoutService(getRuntime()).previewSnapshot(url);
}
