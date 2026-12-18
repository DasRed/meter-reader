import FormSectionView from '@/component/form/FormSectionView';
import MQTTTestButton from '@/component/setup/MQTTTestButton';
import SetupWizard from '@/component/setup/SetupWizard';
import Notice from '@/component/ui/Notice';
import getRuntime from '@/lib/getRuntime';
import SetupFormSections from '@/service/form/SetupFormSections';
import SetupState from '@/service/settings/SetupState';
import type {Metadata} from 'next';
import {getTranslations} from 'next-intl/server';
import Link from 'next/link';

interface PagePropsInterface {
    searchParams: Promise<{error?: string}>;
}

export async function generateMetadata(): Promise<Metadata> {
    return {title: (await getTranslations('setup'))('Setup')};
}

export default async function SetupPage({searchParams}: PagePropsInterface): Promise<React.JSX.Element> {
    const {error} = await searchParams;
    const runtime = getRuntime();
    const t       = await getTranslations('setup');
    const values  = await runtime.settings.get();
    const again   = SetupState.done(runtime.config.configPath);
    // the first run suggests MQTT and the schedule, both stay off until it is finished; a later run shows the current settings
    if (again === false) {
        values.general.schedulerEnabled = true;
        values.mqtt.enabled             = true;
    }

    const intros: Record<string, React.ReactNode> = {
        mqtt:    (
            <>
                <p className="muted mt-2">{t('meter-reader sends the values to Home Assistant through an MQTT broker, for example the Mosquitto add-on, and creates the entities there on its own')}</p>
                <p className="muted small">{t('Leave the broker empty to set it up later on the page Home Assistant')}</p>
            </>
        ),
        models:  <p className="muted mt-2">{t('The models of AI-on-the-edge recognize the digits and pointers; they are downloaded on their own')}</p>,
        reading: <p className="muted mt-2">{t('Almost done: after this step you add your first meter and draw the regions of its digits')}</p>,
        storage: <p className="muted mt-2">{t('Every reading stores the camera picture and the processed picture, so you can check the result later')}</p>,
    };
    const extras: Record<string, React.ReactNode> = {
        mqtt: <MQTTTestButton/>,
    };

    const steps = SetupFormSections.steps().map((step) => ({
        content: step.id === 'welcome' ? (
            <section className="section">
                <header className="section-head">
                    <span className="index">[00]</span>
                    <h2>{t('Welcome to Meter Reader')}</h2>
                </header>
                <div className="section-body">
                    <p className="lead">{again ? t('This wizard goes through the basics once more; your meters stay as they are') : t('There are no settings yet; this wizard sets up the basics in a few steps')}</p>
                    <ul className="arrow-list">
                        <li>{t('Connection to Home Assistant via MQTT')}</li>
                        <li>{t('How long pictures and readings are kept')}</li>
                        <li>{t('Updates of the recognition models')}</li>
                        <li>{t('Reading on a schedule')}</li>
                    </ul>
                    <p className="small muted">{t('Everything is stored in {file} and can be changed later', {file: runtime.settings.file})}</p>
                </div>
            </section>
        ) : (
            <>
                {intros[step.id]}
                {step.sections.map((section, index) => <FormSectionView key={section.id} index={index + 1} section={section} values={values}/>)}
                {extras[step.id]}
            </>
        ),
        id:      step.id,
        title:   t(step.title),
    }));

    return (
        <>
            <div className="page-head">
                <div>
                    <span className="eyebrow">Meter Reader</span>
                    <h1>{t('Setup')}</h1>
                </div>
                {again ? <Link className="button" href="/system">{t('Cancel')}</Link> : null}
            </div>
            <Notice error={error}/>
            <SetupWizard steps={steps}/>
        </>
    );
}
