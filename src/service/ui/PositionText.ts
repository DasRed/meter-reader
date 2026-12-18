/** The value of a roll or pointer as it is shown: cut to tenths like the digit is, 7.97 is 7.9 and not 8.0. */
export default class PositionText {
    static of(value: number | null): string {
        return value === null ? '–' : (Math.floor(value * 10 + 1e-9) / 10).toFixed(1);
    }
}
