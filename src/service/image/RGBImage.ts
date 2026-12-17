import jpeg from 'jpeg-js';

/** 8 bit RGB image without alpha, rows from top to bottom. */
export default class RGBImage {
    readonly data: Uint8ClampedArray;
    readonly height: number;
    readonly width: number;

    constructor(width: number, height: number, data?: Uint8ClampedArray) {
        this.width  = width;
        this.height = height;
        this.data   = data ?? new Uint8ClampedArray(width * height * 3);
        if (this.data.length !== width * height * 3) {
            throw new Error(`Image data has ${this.data.length} bytes, expected ${width * height * 3}.`);
        }
    }

    clone(): RGBImage {
        return new RGBImage(this.width, this.height, new Uint8ClampedArray(this.data));
    }

    static decodeJPEG(bytes: Uint8Array, maxMemoryMB: number = 256): RGBImage {
        const decoded = jpeg.decode(bytes, {formatAsRGBA: false, maxMemoryUsageInMB: maxMemoryMB, useTArray: true});

        return new RGBImage(decoded.width, decoded.height, new Uint8ClampedArray(decoded.data.buffer, decoded.data.byteOffset, decoded.data.byteLength));
    }

    encodeJPEG(quality: number = 85): Uint8Array {
        const rgba = new Uint8Array(this.width * this.height * 4);
        for (let source = 0, target = 0; source < this.data.length; source += 3, target += 4) {
            rgba[target]     = this.data[source];
            rgba[target + 1] = this.data[source + 1];
            rgba[target + 2] = this.data[source + 2];
            rgba[target + 3] = 255;
        }

        return new Uint8Array(jpeg.encode({data: rgba, height: this.height, width: this.width}, quality).data);
    }

    /** Luminance per pixel (BT.601), 0 to 255. */
    grayscale(): Float32Array {
        const result = new Float32Array(this.width * this.height);
        for (let i = 0, p = 0; i < result.length; i++, p += 3) {
            result[i] = 0.299 * this.data[p] + 0.587 * this.data[p + 1] + 0.114 * this.data[p + 2];
        }

        return result;
    }

    /** Channel value with bilinear interpolation, edges are clamped. */
    sample(x: number, y: number, channel: number): number {
        const cx = Math.min(this.width - 1, Math.max(0, x));
        const cy = Math.min(this.height - 1, Math.max(0, y));
        const x0 = Math.floor(cx);
        const y0 = Math.floor(cy);
        const x1 = Math.min(this.width - 1, x0 + 1);
        const y1 = Math.min(this.height - 1, y0 + 1);
        const fx = cx - x0;
        const fy = cy - y0;
        const a  = this.data[(y0 * this.width + x0) * 3 + channel];
        const b  = this.data[(y0 * this.width + x1) * 3 + channel];
        const c  = this.data[(y1 * this.width + x0) * 3 + channel];
        const d  = this.data[(y1 * this.width + x1) * 3 + channel];

        return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
    }
}
