export default interface MeterValueInterface {
    /** A pointer is read together with the next lower one: while that one is in its second half, the higher one has not reached its digit yet */
    analogCarryCheck: boolean;
    /** The digit before the first pointer turns continuously with the pointer instead of jumping */
    continuousLastDigit: boolean;
    /** Moves the decimal point: -3 makes 00793100 to 00793.100 */
    decimalShift: number;
    /** Adds the fraction of the last position as one more decimal */
    extendedResolution: boolean;
    /** Drops unreadable leading positions instead of failing */
    ignoreLeadingNaN: boolean;
    /** Pointer value from which the digit before the pointers counts as turning, default 9.2 */
    transitionStart: number;
}
