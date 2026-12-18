import FormFieldView from '@/component/form/FormFieldView';
import ConfirmButton from '@/component/ui/ConfirmButton';
import Section from '@/component/ui/Section';
import SubmitButton from '@/component/ui/SubmitButton';
import type MeterInterface from '@/model/meter/MeterInterface';
import RegisterFormSections from '@/service/form/RegisterFormSections';
import RegisterName from '@/service/ui/RegisterName';
import {IconChevronDown, IconPlus, IconTrash} from '@tabler/icons-react';
import {getTranslations} from 'next-intl/server';

interface RegisterSectionPropsInterface {
    index: number;
    meter: MeterInterface;
    /** Id of the register that starts opened, e.g. the one just added */
    opened: string | null;
    /** Formatted last value per register id */
    values: Record<string, string>;
}

// the registers of a meter as accordion inside the settings form; adding and removing saves the form as well
export default async function RegisterSection({index, meter, opened, values}: RegisterSectionPropsInterface): Promise<React.JSX.Element> {
    const t     = await getTranslations('meter');
    const field = await getTranslations('field');
    const text  = (key: string): string => (field.has(key) ? field(key) : key);

    return (
        <Section id="registers" index={index} title={t('Registers')} description={t('A meter with several counters, for example high and low tariff, gets one register per counter; each has its own regions, value, plausibility and sensor in Home Assistant')}>
            <div className="accordion">
                {meter.registers.map((register, position) => {
                    const regions = meter.recognition.regions.filter((region) => region.register === register.id).length;

                    return (
                        <details key={register.id} id={`register-${register.id}`} className="accordion-item" open={meter.registers.length === 1 || register.id === opened ? true : undefined}>
                            <summary>
                                <span className="index">[{String(position + 1).padStart(2, '0')}]</span>
                                <span className="accordion-title">{RegisterName.of(register, position, (number) => t('Register {number}', {number}))}</span>
                                <span className="accordion-meta mono">
                                    {values[register.id] ?? '–'} · sensor.{register.entityId} · {t('Regions: {count}', {count: regions})}
                                </span>
                                <IconChevronDown className="accordion-icon" size={18} stroke={1.75} aria-hidden="true"/>
                            </summary>
                            <div className="accordion-body">
                                {RegisterFormSections.all(position).map((group) => (
                                    <fieldset key={group.id} className="accordion-group">
                                        <legend className="eyebrow">{text(group.title)}</legend>
                                        {group.description === undefined ? null : <p className="small muted">{text(group.description)}</p>}
                                        <div className="fields">
                                            {group.fields.map((entry) => <FormFieldView key={entry.name} field={entry} values={meter}/>)}
                                        </div>
                                    </fieldset>
                                ))}
                                {meter.registers.length > 1 ? (
                                    <div className="cluster">
                                        <ConfirmButton name="intent" value={`remove-register:${register.id}`} question={t('Remove the register with its regions? Its sensor disappears from Home Assistant')}>
                                            <IconTrash size={16} stroke={1.75} aria-hidden="true"/>{t('Remove register')}
                                        </ConfirmButton>
                                    </div>
                                ) : null}
                            </div>
                        </details>
                    );
                })}
            </div>
            <div className="cluster">
                <SubmitButton className="button" name="intent" value="add-register"><IconPlus size={18} stroke={1.75} aria-hidden="true"/>{t('Add register')}</SubmitButton>
                <span className="small muted">{t('Saves the form as well; draw the regions of the new register on the picture')}</span>
            </div>
        </Section>
    );
}
