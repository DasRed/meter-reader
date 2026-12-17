export default interface ComposedValueInterface {
    /** Digits per region, null where unreadable */
    digits: (number | null)[];
    /** Digits after the decimal point */
    decimals: number;
    /** Value as text with decimal point, N for unreadable positions, e.g. 00793.1N0 */
    text: string;
}
