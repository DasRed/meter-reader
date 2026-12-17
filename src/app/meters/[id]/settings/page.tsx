import deleteMeter from '@/action/deleteMeter';
import saveMeterSettings from '@/action/saveMeterSettings';
import FormSectionView from '@/component/form/FormSectionView';
import MeterHeader from '@/component/meter/MeterHeader';
import MeterPreview from '@/component/preview/MeterPreview';
import ConfirmButton from '@/component/ui/ConfirmButton';
import Notice from '@/component/ui/Notice';
import Section from '@/component/ui/Section';
import SubmitButton from '@/component/ui/SubmitButton';
import getRuntime from '@/lib/getRuntime';
import MeterFormSections from '@/service/form/MeterFormSections';
import {IconTrash} from '@tabler/icons-react';
import type {Metadata} from 'next';
import {getTranslations} from 'next-intl/server';
import {notFound} from 'next/navigation';

interface PagePropsInterface {
    params: Promise<{id: string}>;
    searchParams: Promise<{error?: string; saved?: string}>;
}

export async function generateMetadata(): Promise<Metadata> {
    return {title: (await getTranslations('meter'))('Settings')};
}

export default async function MeterSettingsPage({params, searchParams}: PagePropsInterface): Promise<React.JSX.Element> {
    const {id}           = await params;
    const {error, saved} = await searchParams;
    const meter          = await getRuntime().settings.getMeter(id);
    if (meter === null) {
        notFound();
    }

    const t        = await getTranslations('meter');
    const field    = await getTranslations('field');
    const sections = MeterFormSections.all();
    const jumps    = [
        ...sections.map((section) => ({id: section.id, label: field.has(section.title) ? field(section.title) : section.title})),
        {id: 'delete', label: t('Danger zone')},
    ];

    return (
        <>
            <MeterHeader current="settings" meter={meter} sections={jumps}/>
            <div className="settings-layout">
                <MeterPreview formId="meter-settings" meterId={meter.id} regions={meter.recognition.regions}/>
                <div className="settings-form">
                    <Notice error={error} saved={saved}/>
                    <form id="meter-settings" action={saveMeterSettings} className="form">
                        <input type="hidden" name="meterId" value={meter.id}/>
                        {sections.map((section, index) => <FormSectionView key={section.id} index={index + 1} section={section} values={meter}/>)}
                        <div className="form-actions">
                            <SubmitButton>{t('Save settings')}</SubmitButton>
                            <span className="small muted">{t('The schedule and Home Assistant pick up the changes right away')}</span>
                        </div>
                    </form>
                    <Section id="delete" index={sections.length + 1} title={t('Danger zone')} description={t('The entities in Home Assistant are removed as well')}>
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
