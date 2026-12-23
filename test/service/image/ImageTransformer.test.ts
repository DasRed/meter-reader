import ImageTransformer from '@/service/image/ImageTransformer';
import RGBImage from '@/service/image/RGBImage';
import JPEGSize from '@/service/ui/JPEGSize';
import {describe, expect, it} from 'vitest';

// 3×2 image, red value of a pixel is its number
function image(): RGBImage {
    const result = new RGBImage(3, 2);
    for (let index = 0; index < 6; index++) {
        result.data[index * 3] = index * 10;
    }

    return result;
}

// the turn around the center alone, without the quarter turns
function center(picture: RGBImage, degrees: number): RGBImage {
    return (ImageTransformer as unknown as {rotateAroundCenter: (image: RGBImage, angle: number) => RGBImage}).rotateAroundCenter(picture, degrees);
}

function reds(picture: RGBImage): number[] {
    return Array.from({length: picture.width * picture.height}, (_, index) => picture.data[index * 3] / 10);
}

describe('ImageTransformer', () => {
    it('turns by quarters without loss', () => {
        expect(reds(ImageTransformer.rotate(image(), 180))).toEqual([5, 4, 3, 2, 1, 0]);

        const right = ImageTransformer.rotate(image(), 90);
        expect([right.width, right.height]).toEqual([2, 3]);
        expect(reds(right)).toEqual([3, 0, 4, 1, 5, 2]);
    });

    it('turns by any angle as the nearest quarter plus the rest', () => {
        const big = new RGBImage(8, 6);
        for (let index = 0; index < big.data.length; index++) {
            big.data[index] = (index * 37) % 256;
        }

        expect(ImageTransformer.rotate(big, 193).data).toEqual(center(ImageTransformer.rotate(big, 180), 13).data);
        expect(ImageTransformer.rotate(big, 347).data).toEqual(center(big, -13).data);
        expect(ImageTransformer.rotate(big, -13).data).toEqual(center(big, -13).data);
        const turned = ImageTransformer.rotate(big, 103.5);
        expect([turned.width, turned.height]).toEqual([6, 8]);
        expect(turned.data).toEqual(center(ImageTransformer.rotate(big, 90), 13.5).data);
        expect([0, 44.9, 45, 45.1, 134.9, 135.1, 225, 315, 315.1, 359.9].map((degrees) => ImageTransformer.quarters(degrees))).toEqual([0, 0, 0, 1, 1, 2, 2, 3, 0, 0]);
    });

    it('mirrors', () => {
        expect(reds(ImageTransformer.mirror(image(), true, false))).toEqual([2, 1, 0, 5, 4, 3]);
        expect(reds(ImageTransformer.mirror(image(), false, true))).toEqual([3, 4, 5, 0, 1, 2]);
    });

    it('crops', () => {
        const cropped = ImageTransformer.crop(image(), {height: 1, width: 2, x: 1, y: 1});

        expect([cropped.width, cropped.height]).toEqual([2, 1]);
        expect(reds(cropped)).toEqual([4, 5]);
    });

    it('encodes a JPEG whose size can be read back', () => {
        const picture = ImageTransformer.resize(image(), 32, 24);

        expect(JPEGSize.of(picture.encodeJPEG(80))).toEqual({height: 24, width: 32});
        expect(JPEGSize.of(new Uint8Array([1, 2, 3]))).toBeNull();
    });
});
