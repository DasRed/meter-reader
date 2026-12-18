import type AlignmentResultInterface from '@/model/image/AlignmentResultInterface';
import type RectangleInterface from '@/model/image/RectangleInterface';
import ImageTransformer from '@/service/image/ImageTransformer';
import RGBImage from '@/service/image/RGBImage';

interface ReferenceMatchInterface {
    area: RectangleInterface;
    template: RGBImage;
}

interface MatchInterface {
    difference: number;
    x: number;
    y: number;
}

/**
 * Finds small reference images (sharp edges, screws, print) in a new picture and moves and turns the picture so the
 * references land where they were when the regions were drawn. One reference corrects the shift, two also the angle.
 */
export default class ImageAligner {
    static align(image: RGBImage, references: ReferenceMatchInterface[], searchRange: number): {image: RGBImage; result: AlignmentResultInterface} {
        if (references.length === 0) {
            return {image, result: {angle: 0, differences: [], shiftX: 0, shiftY: 0}};
        }

        const gray    = image.grayscale();
        const matches = references.map((reference) => ImageAligner.match(gray, image.width, image.height, reference, searchRange));

        // expected and found centers of the references
        const expected = references.map(({area}) => ({x: area.x + area.width / 2, y: area.y + area.height / 2}));
        const found    = matches.map((match, index) => ({x: match.x + references[index].area.width / 2, y: match.y + references[index].area.height / 2}));

        let angle = 0;
        if (references.length >= 2) {
            const expectedAngle = Math.atan2(expected[1].y - expected[0].y, expected[1].x - expected[0].x);
            const foundAngle    = Math.atan2(found[1].y - found[0].y, found[1].x - found[0].x);
            angle               = foundAngle - expectedAngle;
        }

        // maps a target point to the source: turn around the first expected point, then move to the found one
        const cos    = Math.cos(angle);
        const sin    = Math.sin(angle);
        const matrix = [
            cos, -sin, found[0].x - cos * expected[0].x + sin * expected[0].y,
            sin, cos, found[0].y - sin * expected[0].x - cos * expected[0].y,
        ];

        return {
            image:  ImageTransformer.affine(image, matrix),
            result: {
                angle:       angle * 180 / Math.PI,
                differences: matches.map((match) => match.difference),
                shiftX:      found[0].x - expected[0].x,
                shiftY:      found[0].y - expected[0].y,
            },
        };
    }

    /** Mean and standard deviation of the luminance in a window, every step-th pixel; null if it leaves the picture. */
    protected static statistics(gray: Float32Array, width: number, height: number, left: number, top: number, size: {height: number; width: number}, step: number): {deviation: number; mean: number} | null {
        if (left < 0 || top < 0 || left + size.width > width || top + size.height > height) {
            return null;
        }

        let sum     = 0;
        let squares = 0;
        let count   = 0;
        for (let y = 0; y < size.height; y += step) {
            for (let x = 0; x < size.width; x += step) {
                const value = gray[(top + y) * width + left + x];
                sum        += value;
                squares    += value * value;
                count++;
            }
        }
        const mean = sum / count;

        return {deviation: Math.sqrt(Math.max(squares / count - mean * mean, 0)), mean};
    }

    /**
     * Sum of absolute differences on the luminance, coarse every second pixel and then refined around the best hit.
     * Every window is first brought to the brightness and contrast of the reference: the flash and the exposure of
     * cheap cameras change from picture to picture, the shapes do not.
     */
    protected static match(gray: Float32Array, width: number, height: number, {area, template}: ReferenceMatchInterface, searchRange: number): MatchInterface {
        const templateGray = template.grayscale();
        const startX       = Math.round(area.x);
        const startY       = Math.round(area.y);
        const reference    = [1, 2].map((step) => ImageAligner.statistics(templateGray, template.width, template.height, 0, 0, template, step));

        const difference = (offsetX: number, offsetY: number, step: number): number => {
            const left   = startX + offsetX;
            const top    = startY + offsetY;
            const window = ImageAligner.statistics(gray, width, height, left, top, template, step);
            const target = reference[step - 1];
            if (window === null || target === null) {
                return Infinity;
            }

            const scale = window.deviation > 0 ? target.deviation / window.deviation : 1;
            let sum     = 0;
            let count   = 0;
            for (let y = 0; y < template.height; y += step) {
                for (let x = 0; x < template.width; x += step) {
                    const value = (gray[(top + y) * width + left + x] - window.mean) * scale;
                    sum        += Math.abs(value - (templateGray[y * template.width + x] - target.mean));
                    count++;
                }
            }

            return sum / count;
        };

        let best: MatchInterface = {difference: Infinity, x: 0, y: 0};
        for (let offsetY = -searchRange; offsetY <= searchRange; offsetY += 2) {
            for (let offsetX = -searchRange; offsetX <= searchRange; offsetX += 2) {
                const value = difference(offsetX, offsetY, 2);
                if (value < best.difference) {
                    best = {difference: value, x: offsetX, y: offsetY};
                }
            }
        }

        let refined: MatchInterface = {difference: Infinity, x: best.x, y: best.y};
        for (let offsetY = best.y - 2; offsetY <= best.y + 2; offsetY++) {
            for (let offsetX = best.x - 2; offsetX <= best.x + 2; offsetX++) {
                const value = difference(offsetX, offsetY, 1);
                if (value < refined.difference) {
                    refined = {difference: value, x: offsetX, y: offsetY};
                }
            }
        }

        return {difference: refined.difference, x: startX + refined.x, y: startY + refined.y};
    }
}
