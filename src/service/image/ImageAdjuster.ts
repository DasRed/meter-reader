import type ImageAdjustmentInterface from '@/model/image/ImageAdjustmentInterface';
import RGBImage from '@/service/image/RGBImage';

/** Colour and tone adjustments, applied in a fixed order: auto contrast, brightness/contrast, gamma, saturation, sharpness, grayscale, invert. */
export default class ImageAdjuster {
    static adjust(image: RGBImage, adjustment: ImageAdjustmentInterface): RGBImage {
        let result = image.clone();

        if (adjustment.autoContrast) {
            ImageAdjuster.autoContrast(result);
        }
        if (adjustment.brightness !== 0 || adjustment.contrast !== 0 || adjustment.gamma !== 1) {
            ImageAdjuster.applyTable(result, ImageAdjuster.toneTable(adjustment.brightness, adjustment.contrast, adjustment.gamma));
        }
        if (adjustment.saturation !== 0) {
            ImageAdjuster.saturate(result, 1 + adjustment.saturation / 100);
        }
        if (adjustment.sharpness > 0) {
            result = ImageAdjuster.sharpen(result, adjustment.sharpness / 50);
        }
        if (adjustment.grayscale) {
            ImageAdjuster.saturate(result, 0);
        }
        if (adjustment.invert) {
            for (let i = 0; i < result.data.length; i++) {
                result.data[i] = 255 - result.data[i];
            }
        }

        return result;
    }

    protected static applyTable(image: RGBImage, table: Uint8ClampedArray): void {
        for (let i = 0; i < image.data.length; i++) {
            image.data[i] = table[image.data[i]];
        }
    }

    /** Maps the lowest and highest share (default 1 %) of the luminance to 0 and 255. */
    static autoContrast(image: RGBImage, share: number = 0.01): void {
        const histogram = Array.from({length: 256}, () => 0);
        const gray      = image.grayscale();
        for (const value of gray) {
            histogram[Math.round(value)]++;
        }

        const cut = gray.length * share;
        let low   = 0;
        let high  = 255;
        for (let sum = 0; low < 255 && sum + histogram[low] <= cut; low++) {
            sum += histogram[low];
        }
        for (let sum = 0; high > 0 && sum + histogram[high] <= cut; high--) {
            sum += histogram[high];
        }
        if (high <= low) {
            return;
        }

        const table = new Uint8ClampedArray(256);
        for (let value = 0; value < 256; value++) {
            table[value] = (value - low) * 255 / (high - low);
        }
        ImageAdjuster.applyTable(image, table);
    }

    protected static saturate(image: RGBImage, factor: number): void {
        for (let i = 0; i < image.data.length; i += 3) {
            const gray        = 0.299 * image.data[i] + 0.587 * image.data[i + 1] + 0.114 * image.data[i + 2];
            image.data[i]     = gray + (image.data[i] - gray) * factor;
            image.data[i + 1] = gray + (image.data[i + 1] - gray) * factor;
            image.data[i + 2] = gray + (image.data[i + 2] - gray) * factor;
        }
    }

    /** Unsharp mask with a 3x3 box blur. */
    protected static sharpen(image: RGBImage, amount: number): RGBImage {
        const result = image.clone();
        const {height, width} = image;

        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                for (let channel = 0; channel < 3; channel++) {
                    let sum = 0;
                    for (let dy = -1; dy <= 1; dy++) {
                        for (let dx = -1; dx <= 1; dx++) {
                            sum += image.data[((y + dy) * width + x + dx) * 3 + channel];
                        }
                    }
                    const index        = (y * width + x) * 3 + channel;
                    result.data[index] = image.data[index] + (image.data[index] - sum / 9) * amount;
                }
            }
        }

        return result;
    }

    /** Brightness shifts, contrast scales around the middle, gamma bends the curve. */
    static toneTable(brightness: number, contrast: number, gamma: number): Uint8ClampedArray {
        const table  = new Uint8ClampedArray(256);
        const factor = contrast >= 0 ? 1 + contrast / 100 * 3 : 1 + contrast / 100;
        for (let value = 0; value < 256; value++) {
            let result   = (value - 127.5) * factor + 127.5 + brightness * 1.275;
            result       = Math.min(255, Math.max(0, result));
            table[value] = 255 * (result / 255) ** (1 / gamma);
        }

        return table;
    }
}
