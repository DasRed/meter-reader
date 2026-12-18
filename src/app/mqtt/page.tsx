import republishDiscovery from '@/action/republishDiscovery';
import saveSettingsSections from '@/action/saveSettingsSections';
import FormSectionView from '@/component/form/FormSectionView';
import Notice from '@/component/ui/Notice';
import Section from '@/component/ui/Section';
import SubmitButton from '@/component/ui/SubmitButton';
import getRuntime from '@/lib/getRuntime';
import SettingsFormSections from '@/service/form/SettingsFormSections';
import HomeAssistantDiscovery from '@/service/mqtt/HomeAssistantDiscovery';
import {IconSend} from '@tabler/icons-react';
import type {Metadata} from 'next';
import {getTranslations} from 'next-intl/server';

interface PagePropsInterface {
    searchParams: Promise<{error?: string; saved?: string}>;
}

export async function generateMetadata(): Promise<Metadata> {
    return {title: (await getTranslations('navigation'))('Home Assistant')};
}

export default async function MQTTPage({searchParams}: PagePropsInterface): Promise<React.JSX.Element> {
    const {error, saved} = await searchParams;
    const runtime        = getRuntime();
    const settings       = await runtime.settings.get();
    const status         = runtime.mqtt.status;
    const t              = await getTranslations('mqtt');
    let state            = status.connected ? t('Connected') : t('Not connected');
    if (status.enabled === false) {
        state = t('Off');
    }

    return (
        <>
            <div className="page-head">
                <div>
                    <span className="eyebrow">MQTT</span>
                    <h1>{t('Home Assistant')}</h1>
                </div>
                <form action={republishDiscovery}>
                    <SubmitButton className="button"><IconSend size={18} stroke={1.75} aria-hidden="true"/>{t('Send discovery again')}</SubmitButton>
                </form>
            </div>
            <Notice error={error} saved={saved}/>
            <Section index={1} title={t('Connection')}>
                <dl className="stats">
                    <div>
                        <dt>{t('Connection')}</dt>
                        <dd>{state}</dd>
                        <span className="small muted mono">{status.url === '' ? '–' : status.url}</span>
                        {status.error === null ? null : <span className="small" style={{color: 'var(--danger)'}}>{status.error}</span>}
                    </div>
                </dl>
            </Section>
            <Section index={2} title={t('Entities')} description={t('Home Assistant uses these ids only when it creates the entities; if an entity with the same id exists already, for example from AI-on-the-edge, remove or rename it first')}>
                {settings.meters.length === 0 ? <p className="muted small">{t('No meters yet')}</p> : (
                    <ul className="rows">
                        {settings.meters.map((meter) => (
                            <li key={meter.id}>
                                <strong style={{minWidth: '10rem'}}>{meter.name}{meter.homeAssistant.enabled ? '' : ` · ${t('not published')}`}</strong>
                                <span className="cluster">
                                    {HomeAssistantDiscovery.messages(settings.mqtt, meter, runtime.version).map((message) => (
                                        <span key={message.topic} className="chip">{String(message.payload.default_entity_id)}</span>
                                    ))}
                                </span>
                                <span className="topic-list" style={{flexBasis: '100%'}}>
                                    {[...meter.registers.map((register) => HomeAssistantDiscovery.valueTopic(settings.mqtt, meter, register)), HomeAssistantDiscovery.commandTopic(settings.mqtt, meter)].map((topic) => <span key={topic}>{topic}</span>)}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </Section>
            <form action={saveSettingsSections} className="form">
                <input type="hidden" name="form" value="mqtt"/>
                {SettingsFormSections.mqtt().map((section, index) => <FormSectionView key={section.id} index={index + 3} section={section} values={settings}/>)}
                <div className="form-actions">
                    <SubmitButton>{t('Save')}</SubmitButton>
                    <span className="small muted">{t('A changed broker reconnects right away')}</span>
                </div>
            </form>
        </>
    );
}
