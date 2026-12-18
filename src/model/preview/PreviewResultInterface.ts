import type ReadingStatusEnum from '@/enum/ReadingStatusEnum';
import type AlignmentResultInterface from '@/model/image/AlignmentResultInterface';
import type PreviewRegionInterface from '@/model/preview/PreviewRegionInterface';
import type RegisterResultInterface from '@/model/reading/RegisterResultInterface';

export default interface PreviewResultInterface {
    alignment: AlignmentResultInterface | null;
    durationMs: number;
    error: string | null;
    errorValues: Record<string, string>;
    height: number;
    /** Turned, aligned and adjusted picture as data URL; empty if the camera failed */
    image: string;
    /** Time of the stored reading whose camera picture was used, null for a new snapshot */
    pictureTime: string | null;
    regions: PreviewRegionInterface[];
    registers: RegisterResultInterface[];
    status: ReadingStatusEnum | null;
    width: number;
}
