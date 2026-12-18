import ImageAligner from '@/service/image/ImageAligner';
import ImageTransformer from '@/service/image/ImageTransformer';
import RGBImage from '@/service/image/RGBImage';
import {describe, expect, it} from 'vitest';

// a dark picture with a bright cross whose arms differ in length, so it has exactly one place
function picture(shiftX: number, shiftY: number, brightness: number): RGBImage {
    const result = new RGBImage(120, 100);
    for (let y = 0; y < result.height; y++) {
        for (let x = 0; x < result.width; x++) {
            const localX = x - 50 - shiftX;
            const localY = y - 40 - shiftY;
            const lit    = (Math.abs(localY) <= 2 && localX >= -12 && localX <= 20) || (Math.abs(localX) <= 2 && localY >= -8 && localY <= 15);
            const value  = (lit ? 200 : 30 + ((x * 7 + y * 3) % 11)) * brightness;
            const index  = (y * result.width + x) * 3;

            result.data[index]     = value;
            result.data[index + 1] = value;
            result.data[index + 2] = value;
        }
    }

    return result;
}

describe('ImageAligner', () => {
    const area     = {height: 36, width: 44, x: 34, y: 28};
    const template = ImageTransformer.crop(picture(0, 0, 1), area);

    it('finds a moved reference', () => {
        const {result} = ImageAligner.align(picture(6, -4, 1), [{area, template}], 10);

        expect([result.shiftX, result.shiftY]).toEqual([6, -4]);
    });

    it('finds it in a darker picture, as with a weaker flash', () => {
        const {result} = ImageAligner.align(picture(-5, 3, 0.4), [{area, template}], 10);

        expect([result.shiftX, result.shiftY]).toEqual([-5, 3]);
        expect(result.differences[0]).toBeLessThan(10);
    });
});
