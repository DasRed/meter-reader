import type AlignmentReferenceInterface from '@/model/image/AlignmentReferenceInterface';
import type ImageAdjustmentInterface from '@/model/image/ImageAdjustmentInterface';
import type RegionInterface from '@/model/meter/RegionInterface';
import type RegisterOptionInterface from '@/model/preview/RegisterOptionInterface';

/** What the region editor changes: orientation, adjustments, regions and alignment references. */
export default interface MeterLayoutInterface {
    adjustment: ImageAdjustmentInterface;
    alignmentEnabled: boolean;
    /** Ids of references whose pixels are cut anew from the current picture on save */
    capture: string[];
    fineRotation: number;
    meterId: string;
    mirrorHorizontal: boolean;
    mirrorVertical: boolean;
    normalizeRegions: boolean;
    references: AlignmentReferenceInterface[];
    regions: RegionInterface[];
    /** The registers a region can belong to; changed in the settings, not in the editor */
    registers: RegisterOptionInterface[];
    rotation: number;
}
