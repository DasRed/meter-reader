import saveMeterSettings from '@/action/saveMeterSettings';
import FormSectionView from '@/component/form/FormSectionView';
import MeterHeader from '@/component/meter/MeterHeader';
import Notice from '@/component/ui/Notice';
import SubmitButton from '@/component/ui/SubmitButton';
import getRuntime from '@/lib/getRuntime';
import MeterFormSections from '@/service/form/MeterFormSections';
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

    return (
        <>
            <MeterHeader current="settings" meter={meter}/>
            <Notice error={error} saved={saved}/>
            <nav className="section-nav" aria-label={t('Sections')}>
                {sections.map((section, index) => <a key={section.id} href={`#${section.id}`}><span className="index">[{String(index + 1).padStart(2, '0')}]</span> {field.has(section.title) ? field(section.title) : section.title}</a>)}
            </nav>
            <form action={saveMeterSettings} className="form">
                <input type="hidden" name="meterId" value={meter.id}/>
                {sections.map((section, index) => <FormSectionView key={section.id} index={index + 1} section={section} values={meter}/>)}
                <div className="form-actions">
                    <SubmitButton>{t('Save settings')}</SubmitButton>
                    <span className="small muted">{t('The schedule and Home Assistant pick up the changes right away')}</span>
                </div>
            </form>
        </>
    );
}
