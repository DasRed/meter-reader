import type ImageAdjustmentInterface from '@/model/image/ImageAdjustmentInterface';
import type MeterAlignmentInterface from '@/model/meter/MeterAlignmentInterface';

export default interface MeterImageInterface {
    adjustment: ImageAdjustmentInterface;
    alignment: MeterAlignmentInterface;
    /** Quality of the stored images, 1 to 100 */
    jpegQuality: number;
    mirrorHorizontal: boolean;
    mirrorVertical: boolean;
    /** 0 to 360 degrees clockwise with one decimal; the nearest quarter turn decides whether width and height swap */
    rotation: number;
}
