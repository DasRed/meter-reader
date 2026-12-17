import type ImageAdjustmentInterface from '@/model/image/ImageAdjustmentInterface';
import type MeterAlignmentInterface from '@/model/meter/MeterAlignmentInterface';

export default interface MeterImageInterface {
    adjustment: ImageAdjustmentInterface;
    alignment: MeterAlignmentInterface;
    /** -45 to 45 degrees on top of the rotation, clockwise */
    fineRotation: number;
    /** Quality of the stored images, 1 to 100 */
    jpegQuality: number;
    mirrorHorizontal: boolean;
    mirrorVertical: boolean;
    /** 0, 90, 180 or 270 degrees clockwise */
    rotation: number;
}
