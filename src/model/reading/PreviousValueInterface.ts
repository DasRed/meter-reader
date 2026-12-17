export default interface PreviousValueInterface {
    /** Times in a row a value was rejected since the last accepted one */
    rejections: number;
    /** Text of the last rejected value, to count repeated rejections of the same value */
    rejectedText: string | null;
    /** ISO 8601 */
    time: string;
    value: number;
}
