import type ReadingStatusEnum from '@/enum/ReadingStatusEnum';

/** What one reading found for one register of the meter. */
export default interface RegisterResultInterface {
    /** Reason for an error or rejection, as stable key with values */
    error: string | null;
    errorValues: Record<string, string>;
    /** Change per minute against the previous value, null without one */
    rate: number | null;
    /** Recognised value after replacing unreadable positions, null if there is none */
    recognized: number | null;
    registerId: string;
    status: ReadingStatusEnum;
    /** Recognised value as text, N for unreadable positions */
    text: string | null;
    /** Value to publish: the recognised one, or the previous one on rejection, null if there is none */
    value: number | null;
}
