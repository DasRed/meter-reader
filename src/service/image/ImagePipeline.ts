import type AlignmentResultInterface from '@/model/image/AlignmentResultInterface';
import type MeterImageInterface from '@/model/meter/MeterImageInterface';
import type RegionInterface from '@/model/meter/RegionInterface';
import ImageAdjuster from '@/service/image/ImageAdjuster';
import ImageAligner from '@/service/image/ImageAligner';
import ImageTransformer from '@/service/image/ImageTransformer';
import RGBImage from '@/service/image/RGBImage';

interface RegionInputOptionsInterface {
    height: number;
    /** Stretch the contrast of the cut out region */
    normalize: boolean;
    width: number;
}

interface ProcessedImageInterface {
    alignment: AlignmentResultInterface | null;
    /** Aligned and adjusted, the regions are cut from it */
    processed: RGBImage;
    /** Mirrored and rotated, the frame in which regions and references are defined */
    rotated: RGBImage;
}

/** The steps from the camera picture to the model input: mirror, rotate, align, adjust, cut, scale. */
export default class ImagePipeline {
    static process(raw: RGBImage, settings: MeterImageInterface, references: Map<string, RGBImage>): ProcessedImageInterface {
        const rotated = ImagePipeline.rotate(raw, settings);

        let aligned                                     = rotated;
        let alignment: AlignmentResultInterface | null  = null;
        if (settings.alignment.enabled) {
            const matches = settings.alignment.references.flatMap((reference) => {
                const template = references.get(reference.id);

                return template === undefined ? [] : [{area: reference.area, template}];
            });
            if (matches.length > 0) {
                const result = ImageAligner.align(rotated, matches, settings.alignment.searchRange);
                aligned      = result.image;
                alignment    = result.result;
            }
        }

        return {alignment, processed: ImageAdjuster.adjust(aligned, settings.adjustment), rotated};
    }

    /** Region in the size of the model, the picture the model sees. */
    static regionImage(image: RGBImage, region: RegionInterface, options: RegionInputOptionsInterface): RGBImage {
        const cut = ImageTransformer.resize(ImageTransformer.crop(image, region), options.width, options.height);
        if (options.normalize) {
            ImageAdjuster.autoContrast(cut);
        }

        return cut;
    }

    /** Pixels of a region in the size of the model, as float RGB 0 to 255 in NHWC order. */
    static regionInput(image: RGBImage, region: RegionInterface, options: RegionInputOptionsInterface): Float32Array {
        const cut    = ImagePipeline.regionImage(image, region, options);
        const result = new Float32Array(cut.data.length);
        for (let i = 0; i < result.length; i++) {
            result[i] = cut.data[i];
        }

        return result;
    }

    static rotate(raw: RGBImage, settings: MeterImageInterface): RGBImage {
        const mirrored = ImageTransformer.mirror(raw, settings.mirrorHorizontal, settings.mirrorVertical);
        const turned   = ImageTransformer.rotate(mirrored, settings.rotation);

        return settings.fineRotation === 0 ? turned : ImageTransformer.rotate(turned, settings.fineRotation);
    }
}
