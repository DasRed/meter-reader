import type AlignmentReferenceInterface from '@/model/image/AlignmentReferenceInterface';
import type ImageAdjustmentInterface from '@/model/image/ImageAdjustmentInterface';
import type RegionInterface from '@/model/meter/RegionInterface';
import type RegisterOptionInterface from '@/model/preview/RegisterOptionInterface';

/**
 * What the region editor changes: orientation, adjustments, regions and alignment references. References in capture
 * are not used for the alignment, their pixels are cut anew from the editor picture on save.
 */
export default interface MeterLayoutInterface {
    adjustment: ImageAdjustmentInterface;
    alignmentEnabled: boolean;
    /** Ids of references whose pixels are cut anew from the current picture on save */
    capture: string[];
    meterId: string;
    mirrorHorizontal: boolean;
    mirrorVertical: boolean;
    normalizeRegions: boolean;
    references: AlignmentReferenceInterface[];
    regions: RegionInterface[];
    /** The registers a region can belong to; changed in the settings, not in the editor */
    registers: RegisterOptionInterface[];
    /** 0 to 360 degrees clockwise with one decimal */
    rotation: number;
    /** Pixels the references are searched around their position; changed in the settings, not in the editor */
    searchRange: number;
}
