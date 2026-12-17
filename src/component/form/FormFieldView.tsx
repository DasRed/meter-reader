import RangeInput from '@/component/form/RangeInput';
import FormFieldTypeEnum from '@/enum/FormFieldTypeEnum';
import type FormFieldInterface from '@/model/form/FormFieldInterface';
import ObjectPath from '@/service/form/ObjectPath';
import {getTranslations} from 'next-intl/server';

interface FormFieldViewPropsInterface {
    field: FormFieldInterface;
    values: object;
}

// one input of a described field; passwords are never written into the page
export default async function FormFieldView({field, values}: FormFieldViewPropsInterface): Promise<React.JSX.Element> {
    const t     = await getTranslations('field');
    const text  = (key: string): string => (t.has(key) ? t(key) : key);
    const id    = `field-${field.name.replaceAll('.', '-')}`;
    const value = ObjectPath.get(values, field.name);
    const hint  = field.hint === undefined ? null : <span className="field-hint">{text(field.hint)}</span>;

    if (field.type === FormFieldTypeEnum.CHECK) {
        return (
            <div className={field.wide === true ? 'field is-wide' : 'field'}>
                <input type="hidden" name={field.name} value="false"/>
                <label className="check" htmlFor={id}>
                    <input id={id} type="checkbox" name={field.name} value="true" defaultChecked={value === true}/>
                    <span className="stack" style={{gap: '0.2rem'}}>
                        <span className="field-label">{text(field.label)}</span>
                        {hint}
                    </span>
                </label>
            </div>
        );
    }

    let input: React.JSX.Element;
    switch (field.type) {
        case FormFieldTypeEnum.RANGE:
            input = <RangeInput id={id} name={field.name} min={field.min ?? 0} max={field.max ?? 100} step={field.step ?? 1} value={Number(value ?? 0)}/>;
            break;
        case FormFieldTypeEnum.SELECT:
            input = (
                <select id={id} className="select" name={field.name} defaultValue={String(value ?? '')}>
                    {(field.options ?? []).map((option) => <option key={option.value} value={option.value}>{text(option.label)}</option>)}
                </select>
            );
            break;
        case FormFieldTypeEnum.PASSWORD:
            input = <input id={id} className="input" type="password" name={field.name} autoComplete="new-password" placeholder={typeof value === 'string' && value !== '' ? '••••••••' : ''}/>;
            break;
        case FormFieldTypeEnum.NUMBER:
            input = <input id={id} className="input" type="number" inputMode="decimal" name={field.name} min={field.min} max={field.max} step={field.step ?? 1} defaultValue={String(value ?? '')}/>;
            break;
        default:
            input = <input id={id} className="input" type="text" name={field.name} placeholder={field.placeholder} defaultValue={String(value ?? '')}/>;
    }

    return (
        <div className={field.wide === true ? 'field is-wide' : 'field'}>
            <label className="field-label" htmlFor={id}>{text(field.label)}</label>
            {input}
            {hint}
        </div>
    );
}
