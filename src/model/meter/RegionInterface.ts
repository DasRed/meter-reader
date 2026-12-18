import type RegionKindEnum from '@/enum/RegionKindEnum';

export default interface RegionInterface {
    /** Analog pointers only: the scale runs counter clockwise */
    counterClockwise: boolean;
    height: number;
    id: string;
    kind: RegionKindEnum;
    name: string;
    /** Id of the register this position belongs to */
    register: string;
    width: number;
    /** Position in the rotated image (after mirror and rotation, before alignment) */
    x: number;
    y: number;
}
