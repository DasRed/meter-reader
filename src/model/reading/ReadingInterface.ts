import type ReadingStatusEnum from '@/enum/ReadingStatusEnum';
import type AlignmentResultInterface from '@/model/image/AlignmentResultInterface';
import type RegionResultInterface from '@/model/reading/RegionResultInterface';
import type RegisterResultInterface from '@/model/reading/RegisterResultInterface';

export default interface ReadingInterface {
    alignment: AlignmentResultInterface | null;
    durationMs: number;
    /** Error of the whole reading, e.g. the camera did not answer; errors of single registers are on them */
    error: string | null;
    errorValues: Record<string, string>;
    id: number;
    /** Base name of the stored images (…-raw.jpg, …-processed.jpg), null if none were kept */
    image: string | null;
    meterId: string;
    regions: RegionResultInterface[];
    /** One entry per register that was read or set; a value set by hand has only its register */
    registers: RegisterResultInterface[];
    /** The worst status of the registers */
    status: ReadingStatusEnum;
    /** ISO 8601 */
    time: string;
}
