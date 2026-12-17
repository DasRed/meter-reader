import type ReadingStatusEnum from '@/enum/ReadingStatusEnum';
import type AlignmentResultInterface from '@/model/image/AlignmentResultInterface';
import type RegionResultInterface from '@/model/reading/RegionResultInterface';

export default interface ReadingInterface {
    alignment: AlignmentResultInterface | null;
    durationMs: number;
    error: string | null;
    errorValues: Record<string, string>;
    id: number;
    /** Base name of the stored images (…-raw.jpg, …-processed.jpg), null if none were kept */
    image: string | null;
    meterId: string;
    rate: number | null;
    recognized: number | null;
    regions: RegionResultInterface[];
    status: ReadingStatusEnum;
    text: string | null;
    /** ISO 8601 */
    time: string;
    value: number | null;
}
