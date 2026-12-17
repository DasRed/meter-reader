/**
 * Reads an environment variable. The type of the default decides how the value is parsed. Without a
 * default the variable is required.
 */
export default function env<T extends boolean | number | string>(name: string, defaultValue?: T): T {
    const raw = process.env[name];

    if (raw === undefined || raw.trim() === '') {
        if (defaultValue === undefined) {
            throw new Error(`Environment variable ${name} is required.`);
        }

        return defaultValue;
    }

    if (typeof defaultValue === 'number') {
        const value = Number(raw);
        if (Number.isFinite(value) === false) {
            throw new Error(`Environment variable ${name} must be a number, got "${raw}".`);
        }

        return value as T;
    }

    if (typeof defaultValue === 'boolean') {
        const value = raw.trim().toLowerCase();
        if (['1', 'true', 'yes', 'on'].includes(value)) {
            return true as T;
        }
        if (['0', 'false', 'no', 'off'].includes(value)) {
            return false as T;
        }

        throw new Error(`Environment variable ${name} must be a boolean, got "${raw}".`);
    }

    return raw.trim() as T;
}
