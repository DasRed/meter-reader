import type RectangleInterface from '@/model/image/RectangleInterface';
import RGBImage from '@/service/image/RGBImage';

/** Geometric operations: rotation, mirroring, cropping, scaling and affine warps. */
export default class ImageTransformer {
    /**
     * Warps the image with an affine matrix [a, b, c, d, e, f] that maps target to source coordinates:
     * sourceX = a * x + b * y + c, sourceY = d * x + e * y + f.
     */
    static affine(image: RGBImage, matrix: number[], width: number = image.width, height: number = image.height): RGBImage {
        const [a, b, c, d, e, f] = matrix;
        const result             = new RGBImage(width, height);

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const sourceX = a * x + b * y + c;
                const sourceY = d * x + e * y + f;
                const target  = (y * width + x) * 3;
                if (sourceX < -0.5 || sourceY < -0.5 || sourceX > image.width - 0.5 || sourceY > image.height - 0.5) {
                    continue;
                }
                result.data[target]     = image.sample(sourceX, sourceY, 0);
                result.data[target + 1] = image.sample(sourceX, sourceY, 1);
                result.data[target + 2] = image.sample(sourceX, sourceY, 2);
            }
        }

        return result;
    }

    /** Cuts a rectangle, parts outside the image stay black. */
    static crop(image: RGBImage, {height, width, x, y}: RectangleInterface): RGBImage {
        const left   = Math.round(x);
        const top    = Math.round(y);
        const w      = Math.max(1, Math.round(width));
        const h      = Math.max(1, Math.round(height));
        const result = new RGBImage(w, h);

        for (let row = 0; row < h; row++) {
            const sourceY = top + row;
            if (sourceY < 0 || sourceY >= image.height) {
                continue;
            }
            for (let column = 0; column < w; column++) {
                const sourceX = left + column;
                if (sourceX < 0 || sourceX >= image.width) {
                    continue;
                }
                const source               = (sourceY * image.width + sourceX) * 3;
                const target               = (row * w + column) * 3;
                result.data[target]     = image.data[source];
                result.data[target + 1] = image.data[source + 1];
                result.data[target + 2] = image.data[source + 2];
            }
        }

        return result;
    }

    static mirror(image: RGBImage, horizontal: boolean, vertical: boolean): RGBImage {
        if (horizontal === false && vertical === false) {
            return image;
        }

        const result = new RGBImage(image.width, image.height);
        for (let y = 0; y < image.height; y++) {
            const sourceY = vertical ? image.height - 1 - y : y;
            for (let x = 0; x < image.width; x++) {
                const sourceX = horizontal ? image.width - 1 - x : x;
                const source  = (sourceY * image.width + sourceX) * 3;
                const target  = (y * image.width + x) * 3;
                result.data.set(image.data.subarray(source, source + 3), target);
            }
        }

        return result;
    }

    /**
     * Scales to an exact size. Shrinking averages the covered source area (box filter with fractional weights),
     * enlarging interpolates bilinear.
     */
    static resize(image: RGBImage, width: number, height: number): RGBImage {
        if (width === image.width && height === image.height) {
            return image;
        }

        const result = new RGBImage(width, height);
        const scaleX = image.width / width;
        const scaleY = image.height / height;

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const target = (y * width + x) * 3;
                if (scaleX <= 1 && scaleY <= 1) {
                    const sourceX = (x + 0.5) * scaleX - 0.5;
                    const sourceY = (y + 0.5) * scaleY - 0.5;
                    for (let channel = 0; channel < 3; channel++) {
                        result.data[target + channel] = image.sample(sourceX, sourceY, channel);
                    }
                    continue;
                }

                const left   = x * scaleX;
                const right  = (x + 1) * scaleX;
                const top    = y * scaleY;
                const bottom = (y + 1) * scaleY;
                const sums   = [0, 0, 0];
                let weights  = 0;
                for (let sy = Math.floor(top); sy < Math.ceil(bottom); sy++) {
                    const weightY = Math.min(bottom, sy + 1) - Math.max(top, sy);
                    for (let sx = Math.floor(left); sx < Math.ceil(right); sx++) {
                        const weight = (Math.min(right, sx + 1) - Math.max(left, sx)) * weightY;
                        const source = (Math.min(image.height - 1, sy) * image.width + Math.min(image.width - 1, sx)) * 3;
                        sums[0]     += image.data[source] * weight;
                        sums[1]     += image.data[source + 1] * weight;
                        sums[2]     += image.data[source + 2] * weight;
                        weights     += weight;
                    }
                }
                result.data[target]     = sums[0] / weights;
                result.data[target + 1] = sums[1] / weights;
                result.data[target + 2] = sums[2] / weights;
            }
        }

        return result;
    }

    /**
     * Quarter turns of the nearest multiple of 90 degrees (a tie goes to the lower one): they decide whether width and
     * height swap. 103° swaps like 90°, 193° keeps the size like 180°. The browser editor uses the same rule.
     */
    static quarters(degrees: number): number {
        const normalized = ((degrees % 360) + 360) % 360;

        return (Math.ceil(normalized / 90 - 0.5) + 4) % 4;
    }

    /**
     * Rotates clockwise by any angle in degrees around the center: first exactly by the nearest quarter turns, which
     * swap width and height for 90 and 270, then by the rest. 193° is 180° plus 13°, the size stays.
     */
    static rotate(image: RGBImage, degrees: number): RGBImage {
        const normalized = ((degrees % 360) + 360) % 360;
        const quarters   = ImageTransformer.quarters(normalized);
        const turned     = quarters === 0 ? image : ImageTransformer.rotateRight(image, quarters);
        const rest       = normalized - quarters * 90 - (quarters === 0 && normalized > 180 ? 360 : 0);

        return Math.abs(rest) < 1e-9 ? turned : ImageTransformer.rotateAroundCenter(turned, rest);
    }

    /** Turns around the center by up to 45 degrees in either direction and keeps the size. */
    protected static rotateAroundCenter(image: RGBImage, degrees: number): RGBImage {
        const radians = degrees * Math.PI / 180;
        const cos     = Math.cos(radians);
        const sin     = Math.sin(radians);
        const centerX = (image.width - 1) / 2;
        const centerY = (image.height - 1) / 2;

        // inverse rotation: target pixel back to the source
        return ImageTransformer.affine(image, [cos, sin, centerX - cos * centerX - sin * centerY, -sin, cos, centerY + sin * centerX - cos * centerY]);
    }

    protected static rotateRight(image: RGBImage, quarters: number): RGBImage {
        const swap   = quarters % 2 === 1;
        const width  = swap ? image.height : image.width;
        const height = swap ? image.width : image.height;
        const result = new RGBImage(width, height);

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let sourceX = x;
                let sourceY = y;
                if (quarters === 1) {
                    sourceX = y;
                    sourceY = image.height - 1 - x;
                }
                else if (quarters === 2) {
                    sourceX = image.width - 1 - x;
                    sourceY = image.height - 1 - y;
                }
                else if (quarters === 3) {
                    sourceX = image.width - 1 - y;
                    sourceY = x;
                }
                const source = (sourceY * image.width + sourceX) * 3;
                result.data.set(image.data.subarray(source, source + 3), (y * width + x) * 3);
            }
        }

        return result;
    }
}
