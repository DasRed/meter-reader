/** Deep merge of plain objects: values of the source win, arrays and scalars are replaced, missing keys come from the defaults. */
export default class ObjectMerger {
    protected static isObject(value: unknown): value is Record<string, unknown> {
        return typeof value === 'object' && value !== null && Array.isArray(value) === false;
    }

    static merge<T>(defaults: T, source: unknown): T {
        if (ObjectMerger.isObject(defaults) === false || ObjectMerger.isObject(source) === false) {
            if (source === undefined || source === null) {
                return defaults;
            }
            if (defaults !== null && typeof defaults !== typeof source) {
                return defaults;
            }

            return source as T;
        }

        const result: Record<string, unknown> = {...defaults};
        for (const [key, value] of Object.entries(source)) {
            result[key] = key in defaults ? ObjectMerger.merge((defaults as Record<string, unknown>)[key], value) : value;
        }

        return result as T;
    }
}
