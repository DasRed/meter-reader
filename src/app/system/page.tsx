import saveSettingsSections from '@/action/saveSettingsSections';
import FormSectionView from '@/component/form/FormSectionView';
import Notice from '@/component/ui/Notice';
import Section from '@/component/ui/Section';
import SubmitButton from '@/component/ui/SubmitButton';
import LogLevelEnum from '@/enum/LogLevelEnum';
import getRuntime from '@/lib/getRuntime';
import SettingsFormSections from '@/service/form/SettingsFormSections';
import type {Metadata} from 'next';
import {getFormatter, getTranslations} from 'next-intl/server';
import Link from 'next/link';

interface PagePropsInterface {
    searchParams: Promise<{error?: string; saved?: string}>;
}

const LEVELS: Readonly<Record<LogLevelEnum, string>> = {
    [LogLevelEnum.DEBUG]: '',
    [LogLevelEnum.ERROR]: 'is-error',
    [LogLevelEnum.INFO]:  '',
    [LogLevelEnum.WARN]:  'is-warn',
};

export async function generateMetadata(): Promise<Metadata> {
    return {title: (await getTranslations('navigation'))('System')};
}

export default async function SystemPage({searchParams}: PagePropsInterface): Promise<React.JSX.Element> {
    const {error, saved} = await searchParams;
    const runtime        = getRuntime();
    const settings       = await runtime.settings.get();
    const t              = await getTranslations('system');
    const format         = await getFormatter();
    const config         = runtime.config;
    const entries        = runtime.logger.entries();
    const facts          = [
        {label: t('Version'), value: runtime.version},
        {label: t('Config folder'), value: config.configPath},
        {label: t('Settings file'), value: runtime.settings.file},
        {label: t('Schedule'), value: settings.general.schedulerEnabled ? t('on') : t('off')},
        {label: t('Login'), value: config.auth.password === '' ? t('off') : t('on, user {user}', {user: config.auth.username})},
        {label: t('Log level'), value: config.log.level},
        {label: t('Node'), value: process.version},
    ];

    return (
        <>
            <div className="page-head">
                <div>
                    <span className="eyebrow">Meter Reader</span>
                    <h1>{t('System')}</h1>
                </div>
            </div>
            <Notice error={error} saved={saved}/>
            <Section index={1} title={t('Overview')}>
                <dl className="facts">
                    {facts.map((fact) => (
                        <div key={fact.label} style={{display: 'contents'}}>
                            <dt>{fact.label}</dt>
                            <dd className="mono small">{fact.value}</dd>
                        </div>
                    ))}
                </dl>
                <div className="cluster">
                    <Link className="button" href="/setup">{t('Run the setup wizard again')}</Link>
                </div>
            </Section>
            <form action={saveSettingsSections} className="form">
                <input type="hidden" name="form" value="general"/>
                {SettingsFormSections.general().map((section, index) => <FormSectionView key={section.id} index={index + 2} section={section} values={settings}/>)}
                <div className="form-actions">
                    <SubmitButton>{t('Save')}</SubmitButton>
                </div>
            </form>
            <Section index={SettingsFormSections.general().length + 2} title={t('Log')}>
                <pre className="log">
                    {entries.length === 0 ? t('No entries yet') : entries.map((entry, index) => (
                        <span key={`${entry.time}-${index}`} className={LEVELS[entry.level]}>
                            {format.dateTime(new Date(entry.time), {dateStyle: 'short', timeStyle: 'medium'})} {entry.level.toUpperCase().padEnd(5)} [{entry.scope}] {entry.message}{'\n'}
                        </span>
                    ))}
                </pre>
            </Section>
        </>
    );
}
