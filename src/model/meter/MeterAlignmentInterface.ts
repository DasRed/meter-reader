import type AlignmentReferenceInterface from '@/model/image/AlignmentReferenceInterface';

export default interface MeterAlignmentInterface {
    enabled: boolean;
    /** Mean difference per pixel above which a reference counts as not found and the reading fails, 0 = no limit */
    maxDifference: number;
    references: AlignmentReferenceInterface[];
    /** Pixels the references are searched around their position */
    searchRange: number;
}
