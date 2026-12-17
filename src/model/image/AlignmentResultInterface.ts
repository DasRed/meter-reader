export default interface AlignmentResultInterface {
    /** Angle in degrees the image was turned to match the references */
    angle: number;
    /** Mean absolute difference per pixel of every reference at its best position, 0 is a perfect match */
    differences: number[];
    shiftX: number;
    shiftY: number;
}
