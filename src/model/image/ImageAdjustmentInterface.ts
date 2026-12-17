export default interface ImageAdjustmentInterface {
    /** Stretches the histogram so that the darkest and brightest percent become black and white */
    autoContrast: boolean;
    /** -100 to 100, added to every channel */
    brightness: number;
    /** -100 to 100, 0 leaves the contrast */
    contrast: number;
    /** 0.2 to 5, 1 leaves the image */
    gamma: number;
    grayscale: boolean;
    invert: boolean;
    /** -100 (gray) to 100 */
    saturation: number;
    /** 0 to 100, strength of an unsharp mask */
    sharpness: number;
}
