/** Meter values with a fixed number of decimals in the language of the page. */
export default class ValueFormat {
    static format(value: number | null, decimals: number, locale: string): string {
        if (value === null) {
            return '–';
        }

        return new Intl.NumberFormat(locale, {maximumFractionDigits: decimals, minimumFractionDigits: decimals}).format(value);
    }
}
