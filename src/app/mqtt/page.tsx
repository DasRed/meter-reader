import republishDiscovery from '@/action/republishDiscovery';
import saveSettingsSections from '@/action/saveSettingsSections';
import FormSectionView from '@/component/form/FormSectionView';
import Notice from '@/component/ui/Notice';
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
                    <span className="tile-label">MQTT</span>
                    <h1>{t('Home Assistant')}</h1>
                </div>
                <form action={republishDiscovery}>
                    <SubmitButton className="button"><IconSend size={18} stroke={1.75} aria-hidden="true"/>{t('Send discovery again')}</SubmitButton>
                </form>
            </div>
            <Notice error={error} saved={saved}/>
            <div className="plan">
                <section className={status.connected ? 'tile is-dark span-2 md-span-2 xl-span-2' : 'tile span-2 md-span-2 xl-span-2'}>
                    <span className="tile-label">{t('Connection')}</span>
                    <h2>{state}</h2>
                    <span className="small mono">{status.url === '' ? '–' : status.url}</span>
                    {status.error === null ? null : <span className="small">{status.error}</span>}
                </section>
                <section className="tile is-compact span-2 md-span-2 xl-span-4">
                    <span className="tile-label">{t('Entities')}</span>
                    {settings.meters.length === 0 ? <p className="muted small">{t('No meters yet')}</p> : null}
                    {settings.meters.map((meter) => (
                        <div key={meter.id} className="stack" style={{gap: '0.3rem'}}>
                            <strong>{meter.name}{meter.homeAssistant.enabled ? '' : ` · ${t('not published')}`}</strong>
                            <span className="cluster">
                                {HomeAssistantDiscovery.messages(settings.mqtt, meter, runtime.version).map((message) => (
                                    <span key={message.topic} className="chip">{String(message.payload.default_entity_id)}</span>
                                ))}
                            </span>
                            <span className="small muted mono">{HomeAssistantDiscovery.valueTopic(settings.mqtt, meter)} · {HomeAssistantDiscovery.commandTopic(settings.mqtt, meter)}</span>
                        </div>
                    ))}
                    <p className="small muted">{t('Home Assistant uses these ids only when it creates the entities; if an entity with the same id exists already, for example from AI-on-the-edge, remove or rename it first')}</p>
                </section>
            </div>
            <form action={saveSettingsSections} className="form">
                <input type="hidden" name="form" value="mqtt"/>
                {SettingsFormSections.mqtt().map((section) => <FormSectionView key={section.id} section={section} values={settings}/>)}
                <div className="form-actions">
                    <SubmitButton>{t('Save')}</SubmitButton>
                    <span className="small muted">{t('A changed broker reconnects right away')}</span>
                </div>
            </form>
        </>
    );
}
