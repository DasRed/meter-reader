import type RegionKindEnum from '@/enum/RegionKindEnum';

export default interface RegionResultInterface {
    /** Probability of the best class or fit of the two best classes, null for pointer models */
    confidence: number | null;
    /** Digit the composition chose for this position, null for N */
    digit: number | null;
    kind: RegionKindEnum;
    regionId: string;
    /** Position of the roll or pointer from 0 to 9.99, null if unreadable */
    value: number | null;
}
