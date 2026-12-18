import StatusBadge from '@/component/meter/StatusBadge';
import Notice from '@/component/ui/Notice';
import Section from '@/component/ui/Section';
import getRuntime from '@/lib/getRuntime';
import MeterValueText from '@/service/ui/MeterValueText';
import {IconArrowRight, IconPlus} from '@tabler/icons-react';
import type {Metadata} from 'next';
import {getFormatter, getLocale, getTranslations} from 'next-intl/server';
import Link from 'next/link';

interface PagePropsInterface {
    searchParams: Promise<{error?: string; saved?: string}>;
}

export async function generateMetadata(): Promise<Metadata> {
    return {title: (await getTranslations('navigation'))('Meters')};
}

export default async function DashboardPage({searchParams}: PagePropsInterface): Promise<React.JSX.Element> {
    const {error, saved} = await searchParams;
    const runtime        = getRuntime();
    const settings       = await runtime.settings.get();
    const t              = await getTranslations('dashboard');
    const meterText      = await getTranslations('meter');
    const format         = await getFormatter();
    const locale         = await getLocale();
    const mqtt           = runtime.mqtt.status;
    const used           = [...new Set(settings.meters.flatMap((meter) => [meter.recognition.digitModel, meter.recognition.analogModel]))];
    const models         = await runtime.models.statuses(used);
    const updates        = models.filter((model) => model.used && model.updateAvailable).length;
    const missing        = models.filter((model) => model.used && model.installed === false).length;
    let mqttText         = mqtt.connected ? t('Connected') : t('Not connected');
    if (mqtt.enabled === false) {
        mqttText = t('MQTT is off');
    }
    let modelText = updates > 0 ? t('{count} updates', {count: updates}) : t('Up to date');
    if (missing > 0) {
        modelText = t('{count} missing', {count: missing});
    }

    return (
        <>
            <div className="page-head">
                <div>
                    <span className="eyebrow">Meter Reader {runtime.version}</span>
                    <h1>{t('Meters')}</h1>
                </div>
                <Link className="button is-primary" href="/meters/new"><IconPlus size={18} stroke={2} aria-hidden="true"/>{t('Add meter')}</Link>
            </div>
            <Notice error={error} saved={saved}/>
            {settings.meters.length === 0 ? (
                <div className="empty">
                    <span className="index">[00]</span>
                    <h2>{t('Add your first meter')}</h2>
                    <p className="muted">{t('Enter the snapshot URL of the camera, then draw the regions of the digits on the picture')}</p>
                    <Link className="button is-primary" href="/meters/new">{t('Start')}<IconArrowRight size={18} stroke={2} aria-hidden="true"/></Link>
                </div>
            ) : (
                <ul className="meter-list">
                    {settings.meters.map((meter, index) => {
                        const values  = MeterValueText.entries(meter, (registerId) => runtime.history.getState(meter.id, registerId), locale, (number) => meterText('Register {number}', {number}));
                        const last    = runtime.history.getReadings(meter.id, 1)[0] ?? null;
                        const planned = runtime.scheduler.status(meter.id);

                        return (
                            <li key={meter.id}>
                                <Link className="meter-row" href={`/meters/${meter.id}`}>
                                    <span className="index">[{String(index + 1).padStart(2, '0')}]</span>
                                    <span className="meter-row-name">{meter.name}<StatusBadge status={last?.status ?? null}/></span>
                                    {values.length === 1 ? <span className="meter-row-value">{values[0].value} <small>{meter.homeAssistant.unit}</small></span> : (
                                        <span className="meter-row-values">
                                            {values.map((entry) => (
                                                <span key={entry.label} className="meter-row-register">
                                                    <span className="meter-row-label">{entry.label}</span>
                                                    <span className="meter-row-value">{entry.value} <small>{meter.homeAssistant.unit}</small></span>
                                                </span>
                                            ))}
                                        </span>
                                    )}
                                    <span className="meter-row-meta">
                                        {last === null ? t('No reading yet') : t('Last reading {time}', {time: format.relativeTime(new Date(last.time), new Date())})}
                                        {meter.enabled === false ? ` · ${t('off')}` : ''}
                                        {planned.nextRun === null ? '' : ` · ${t('next {time}', {time: format.relativeTime(new Date(planned.nextRun), new Date())})}`}
                                    </span>
                                    <IconArrowRight className="meter-row-arrow" size={22} stroke={1.75} aria-hidden="true"/>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
            <Section index={settings.meters.length + 1} title={t('Status')}>
                <dl className="stats">
                    <div>
                        <dt>{t('Home Assistant')}</dt>
                        <dd><Link href="/mqtt">{mqttText}</Link></dd>
                        <span className="small muted mono">{mqtt.error ?? (mqtt.url === '' ? '–' : mqtt.url)}</span>
                    </div>
                    <div>
                        <dt>{t('Models')}</dt>
                        <dd><Link href="/models">{modelText}</Link></dd>
                        <span className="small muted">{t('AI-on-the-edge models')}</span>
                    </div>
                    <div>
                        <dt>{t('Schedule')}</dt>
                        <dd><Link href="/system">{settings.general.schedulerEnabled ? t('on') : t('off')}</Link></dd>
                        <span className="small muted">{settings.general.schedulerEnabled ? t('Meters are read on their interval') : t('Readings only on request')}</span>
                    </div>
                </dl>
            </Section>
        </>
    );
}
