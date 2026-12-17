/** Reads and writes values of nested objects by dotted paths like image.adjustment.contrast. */
export default class ObjectPath {
    static get(target: unknown, path: string): unknown {
        let current = target;
        for (const key of path.split('.')) {
            if (current === null || typeof current !== 'object') {
                return undefined;
            }
            current = (current as Record<string, unknown>)[key];
        }

        return current;
    }

    static set(target: object, path: string, value: unknown): void {
        const keys    = path.split('.');
        const last    = keys.pop() as string;
        let current   = target as Record<string, unknown>;
        for (const key of keys) {
            if (current[key] === null || typeof current[key] !== 'object') {
                current[key] = {};
            }
            current = current[key] as Record<string, unknown>;
        }
        current[last] = value;
    }
}
