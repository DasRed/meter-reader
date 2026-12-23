'use client';

import type AlignmentResultInterface from '@/model/image/AlignmentResultInterface';
import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';
import ImageAdjuster from '@/service/image/ImageAdjuster';
import ImageAligner from '@/service/image/ImageAligner';
import type RGBImage from '@/service/image/RGBImage';
import BrowserPicture from '@/service/regions/BrowserPicture';
import {useMemo} from 'react';

interface LayoutPictureInterface {
    alignment: AlignmentResultInterface | null;
    picture: ImageData;
}

/**
 * The editor picture with the settings of the layout, computed in the browser in the order of the server: mirror and
 * turn, align with the stored references (not those cut anew on save), adjust. Every step is kept until its inputs
 * change, so a slider of the adjustments does not turn the picture again.
 */
export default function useLayoutPicture(bitmap: ImageBitmap | null, layout: MeterLayoutInterface, templates: Map<string, RGBImage>): LayoutPictureInterface | null {
    const {adjustment, alignmentEnabled, capture, mirrorHorizontal, mirrorVertical, references, rotation, searchRange} = layout;

    const frame = useMemo(() => (bitmap === null ? null : BrowserPicture.frame(bitmap, rotation, mirrorHorizontal, mirrorVertical)), [bitmap, rotation, mirrorHorizontal, mirrorVertical]);

    const aligned = useMemo(() => {
        if (frame === null) {
            return null;
        }

        const matches = alignmentEnabled ? references.flatMap((reference) => {
            const template = templates.get(reference.id);

            return template === undefined || capture.includes(reference.id) ? [] : [{area: reference.area, template}];
        }) : [];
        if (matches.length === 0) {
            return {image: frame, result: null};
        }

        return ImageAligner.align(frame, matches, searchRange);
    }, [frame, alignmentEnabled, references, capture, templates, searchRange]);

    return useMemo(() => {
        if (aligned === null) {
            return null;
        }

        return {alignment: aligned.result, picture: BrowserPicture.toImageData(ImageAdjuster.adjust(aligned.image, adjustment))};
    }, [aligned, adjustment]);
}
