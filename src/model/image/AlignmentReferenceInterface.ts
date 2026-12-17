import type RectangleInterface from '@/model/image/RectangleInterface';

export default interface AlignmentReferenceInterface {
    /** Where the reference sits in the rotated image, its pixels are stored as file next to the configuration */
    area: RectangleInterface;
    id: string;
}
