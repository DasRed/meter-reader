import FormFieldView from '@/component/form/FormFieldView';
import Section from '@/component/ui/Section';
import type FormSectionInterface from '@/model/form/FormSectionInterface';
import {getTranslations} from 'next-intl/server';

interface FormSectionViewPropsInterface {
    index: number;
    section: FormSectionInterface;
    values: object;
}

// a numbered section with the title, the description and the fields of a form section
export default async function FormSectionView({index, section, values}: FormSectionViewPropsInterface): Promise<React.JSX.Element> {
    const t    = await getTranslations('field');
    const text = (key: string): string => (t.has(key) ? t(key) : key);

    return (
        <Section id={section.id} index={index} title={text(section.title)} description={section.description === undefined ? undefined : text(section.description)}>
            <div className="fields">
                {section.fields.map((field) => <FormFieldView key={field.name} field={field} values={values}/>)}
            </div>
        </Section>
    );
}
