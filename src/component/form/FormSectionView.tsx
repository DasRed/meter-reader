import FormFieldView from '@/component/form/FormFieldView';
import type FormSectionInterface from '@/model/form/FormSectionInterface';
import {getTranslations} from 'next-intl/server';

interface FormSectionViewPropsInterface {
    section: FormSectionInterface;
    values: object;
}

// a tile with the title, the description and the fields of a section
export default async function FormSectionView({section, values}: FormSectionViewPropsInterface): Promise<React.JSX.Element> {
    const t    = await getTranslations('field');
    const text = (key: string): string => (t.has(key) ? t(key) : key);

    return (
        <section id={section.id} className="tile is-compact form-section">
            <header>
                <h2>{text(section.title)}</h2>
                {section.description === undefined ? null : <p className="muted small">{text(section.description)}</p>}
            </header>
            <div className="fields">
                {section.fields.map((field) => <FormFieldView key={field.name} field={field} values={values}/>)}
            </div>
        </section>
    );
}
