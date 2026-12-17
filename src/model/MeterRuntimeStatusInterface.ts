export default interface MeterRuntimeStatusInterface {
    /** ISO 8601 of the next planned reading, null if the meter is not scheduled */
    nextRun: string | null;
    running: boolean;
}
