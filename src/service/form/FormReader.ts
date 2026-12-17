import FormFieldTypeEnum from '@/enum/FormFieldTypeEnum';
import type FormFieldInterface from '@/model/form/FormFieldInterface';
import type FormSectionInterface from '@/model/form/FormSectionInterface';
import ObjectPath from '@/service/form/ObjectPath';

/** Writes the submitted values of the described fields onto a copy of an object; invalid input keeps the old value. */
export default class FormReader {
    static apply<T extends object>(target: T, data: FormData, sections: FormSectionInterface[]): T {
        const result = structuredClone(target);
        for (const field of sections.flatMap((section) => section.fields)) {
            const values = data.getAll(field.name).filter((value) => typeof value === 'string');
            if (values.length === 0) {
                continue;
            }

            const value = FormReader.convert(field, values, ObjectPath.get(target, field.name));
            if (value !== undefined) {
                ObjectPath.set(result, field.name, value);
            }
        }

        return result;
    }

    protected static clamp(field: FormFieldInterface, value: number): number {
        const lower = field.min ?? Number.NEGATIVE_INFINITY;
        const upper = field.max ?? Number.POSITIVE_INFINITY;

        return Math.min(upper, Math.max(lower, value));
    }

    /** undefined keeps the current value */
    protected static convert(field: FormFieldInterface, values: string[], current: unknown): unknown {
        // a checkbox comes after a hidden "false", so the last value wins
        const value = values[values.length - 1];

        switch (field.type) {
            case FormFieldTypeEnum.CHECK:
                return value === 'true';
            case FormFieldTypeEnum.NUMBER:
            case FormFieldTypeEnum.RANGE: {
                const number = Number(value.replace(',', '.'));
                if (value.trim() === '' || Number.isFinite(number) === false) {
                    return undefined;
                }
                const clamped = FormReader.clamp(field, number);

                // whole steps (or none) mean whole numbers
                return Number.isInteger(field.step ?? 1) ? Math.round(clamped) : clamped;
            }
            case FormFieldTypeEnum.SELECT: {
                const option = field.options?.find((entry) => entry.value === value);
                if (option === undefined) {
                    return undefined;
                }

                return typeof current === 'number' ? Number(option.value) : option.value;
            }
            // an empty password keeps the stored one, it is never sent to the browser
            case FormFieldTypeEnum.PASSWORD:
                return value === '' ? undefined : value;
            case FormFieldTypeEnum.TEXT:
                return value.trim();
            default:
                return undefined;
        }
    }
}
