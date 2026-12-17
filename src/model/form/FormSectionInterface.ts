import type FormFieldInterface from '@/model/form/FormFieldInterface';

export default interface FormSectionInterface {
    /** Translation key of the namespace field */
    description?: string;
    fields: FormFieldInterface[];
    /** Anchor of the section */
    id: string;
    /** Translation key of the namespace field */
    title: string;
}
