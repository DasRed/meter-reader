import type FormFieldTypeEnum from '@/enum/FormFieldTypeEnum';
import type FormOptionInterface from '@/model/form/FormOptionInterface';

export default interface FormFieldInterface {
    /** Translation key of the namespace field */
    hint?: string;
    /** Translation key of the namespace field */
    label: string;
    max?: number;
    min?: number;
    /** Dotted path into the edited object, e.g. source.url */
    name: string;
    options?: FormOptionInterface[];
    placeholder?: string;
    step?: number;
    type: FormFieldTypeEnum;
    /** Spans the whole row */
    wide?: boolean;
}
