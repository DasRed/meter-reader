import ImageTransformer from '@/service/image/ImageTransformer';
import RGBImage from '@/service/image/RGBImage';

/**
 * The camera picture in the browser: decoded once, then mirrored and turned on a canvas with the same geometry as
 * ImagePipeline.rotate on the server (nearest quarter turn decides the size, the rest turns around the center).
 */
export default class BrowserPicture {
    static async decode(source: string): Promise<ImageBitmap> {
        const response = await fetch(source, {cache: 'no-store'});
        if (response.ok === false) {
            throw new Error(`Picture not found (${response.status})`);
        }

        return createImageBitmap(await response.blob());
    }

    /** Mirrored and turned clockwise; one canvas transform does what the server does in steps. */
    static frame(bitmap: ImageBitmap, degrees: number, mirrorHorizontal: boolean, mirrorVertical: boolean): RGBImage {
        const swap    = ImageTransformer.quarters(degrees) % 2 === 1;
        const width   = swap ? bitmap.height : bitmap.width;
        const height  = swap ? bitmap.width : bitmap.height;
        const canvas  = new OffscreenCanvas(width, height);
        const context = canvas.getContext('2d', {willReadFrequently: true});
        if (context === null) {
            throw new Error('No canvas in this browser');
        }

        context.imageSmoothingQuality = 'high';
        context.translate(width / 2, height / 2);
        context.rotate(degrees * Math.PI / 180);
        context.scale(mirrorHorizontal ? -1 : 1, mirrorVertical ? -1 : 1);
        context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);

        return BrowserPicture.fromRGBA(context.getImageData(0, 0, width, height));
    }

    static fromBitmap(bitmap: ImageBitmap): RGBImage {
        return BrowserPicture.frame(bitmap, 0, false, false);
    }

    protected static fromRGBA(data: ImageData): RGBImage {
        const result = new RGBImage(data.width, data.height);
        for (let source = 0, target = 0; source < data.data.length; source += 4, target += 3) {
            result.data[target]     = data.data[source];
            result.data[target + 1] = data.data[source + 1];
            result.data[target + 2] = data.data[source + 2];
        }

        return result;
    }

    static toImageData(image: RGBImage): ImageData {
        const result = new ImageData(image.width, image.height);
        for (let source = 0, target = 0; source < image.data.length; source += 3, target += 4) {
            result.data[target]     = image.data[source];
            result.data[target + 1] = image.data[source + 1];
            result.data[target + 2] = image.data[source + 2];
            result.data[target + 3] = 255;
        }

        return result;
    }
}
