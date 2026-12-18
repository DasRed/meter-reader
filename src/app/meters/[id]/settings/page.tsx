import deleteMeter from '@/action/deleteMeter';
import saveMeterSettings from '@/action/saveMeterSettings';
import FormSectionView from '@/component/form/FormSectionView';
import MeterHeader from '@/component/meter/MeterHeader';
import MeterPreview from '@/component/preview/MeterPreview';
import RegisterSection from '@/component/register/RegisterSection';
import ConfirmButton from '@/component/ui/ConfirmButton';
import Notice from '@/component/ui/Notice';
import Section from '@/component/ui/Section';
import SubmitButton from '@/component/ui/SubmitButton';
import getRuntime from '@/lib/getRuntime';
import MeterFormSections from '@/service/form/MeterFormSections';
import MeterDecimals from '@/service/reading/MeterDecimals';
import RegisterName from '@/service/ui/RegisterName';
import ValueFormat from '@/service/ui/ValueFormat';
import {IconTrash} from '@tabler/icons-react';
import type {Metadata} from 'next';
import {getLocale, getTranslations} from 'next-intl/server';
import {notFound} from 'next/navigation';

interface PagePropsInterface {
    params: Promise<{id: string}>;
    searchParams: Promise<{error?: string; register?: string; saved?: string}>;
}

export async function generateMetadata(): Promise<Metadata> {
    return {title: (await getTranslations('meter'))('Settings')};
}

export default async function MeterSettingsPage({params, searchParams}: PagePropsInterface): Promise<React.JSX.Element> {
    const {id}                     = await params;
    const {error, register, saved} = await searchParams;
    const runtime                  = getRuntime();
    const meter                    = await runtime.settings.getMeter(id);
    if (meter === null) {
        notFound();
    }

    const t         = await getTranslations('meter');
    const field     = await getTranslations('field');
    const locale    = await getLocale();
    const sections  = MeterFormSections.all();
    // the registers come right before Home Assistant
    const split     = sections.findIndex((section) => section.id === 'homeAssistant');
    const before    = sections.slice(0, split);
    const after     = sections.slice(split);
    const title     = (key: string): string => (field.has(key) ? field(key) : key);
    const jumps     = [
        ...before.map((section) => ({id: section.id, label: title(section.title)})),
        {id: 'registers', label: t('Registers')},
        ...after.map((section) => ({id: section.id, label: title(section.title)})),
        {id: 'delete', label: t('Danger zone')},
    ];
    const registers = meter.registers.map((entry, index) => ({id: entry.id, label: RegisterName.of(entry, index, (number) => t('Register {number}', {number}))}));
    const values    = Object.fromEntries(meter.registers.map((entry) => [
        entry.id,
        `${ValueFormat.format(runtime.history.getState(meter.id, entry.id)?.value ?? null, Math.min(meter.homeAssistant.precision, MeterDecimals.of(meter, entry)), locale)} ${meter.homeAssistant.unit}`.trim(),
    ]));

    return (
        <>
            <MeterHeader current="settings" meter={meter} sections={jumps}/>
            <div className="settings-layout">
                <MeterPreview formId="meter-settings" meterId={meter.id} regions={meter.recognition.regions} registers={registers}/>
                <div className="settings-form">
                    <Notice error={error} saved={saved}/>
                    <form id="meter-settings" action={saveMeterSettings} className="form">
                        <input type="hidden" name="meterId" value={meter.id}/>
                        {/* Enter in a field saves; without this the first button in the form, "Add register", would take it */}
                        <button type="submit" className="visually-hidden" tabIndex={-1} aria-hidden="true"/>
                        {before.map((section, index) => <FormSectionView key={section.id} index={index + 1} section={section} values={meter}/>)}
                        <RegisterSection index={before.length + 1} meter={meter} opened={register ?? null} values={values}/>
                        {after.map((section, index) => <FormSectionView key={section.id} index={before.length + index + 2} section={section} values={meter}/>)}
                        <div className="form-actions">
                            <SubmitButton>{t('Save settings')}</SubmitButton>
                            <span className="small muted">{t('The schedule and Home Assistant pick up the changes right away')}</span>
                        </div>
                    </form>
                    <Section id="delete" index={sections.length + 2} title={t('Danger zone')} description={t('The entities in Home Assistant are removed as well')}>
                        <form action={deleteMeter}>
                            <input type="hidden" name="meterId" value={meter.id}/>
                            <ConfirmButton className="button is-danger" question={t('Delete the meter with all readings and pictures?')}>
                                <IconTrash size={18} stroke={1.75} aria-hidden="true"/>{t('Delete meter')}
                            </ConfirmButton>
                        </form>
                    </Section>
                </div>
            </div>
        </>
    );
}
