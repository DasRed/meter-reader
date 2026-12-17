import StatusBadge from '@/component/meter/StatusBadge';
import Notice from '@/component/ui/Notice';
import getRuntime from '@/lib/getRuntime';
import ValueFormat from '@/service/ui/ValueFormat';
import {IconArrowUpRight, IconBrain, IconPlus, IconWifi} from '@tabler/icons-react';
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
                    <span className="tile-label">Meter Reader {runtime.version}</span>
                    <h1>{t('Meters')}</h1>
                </div>
                <Link className="button is-primary" href="/meters/new"><IconPlus size={18} stroke={2} aria-hidden="true"/>{t('Add meter')}</Link>
            </div>
            <Notice error={error} saved={saved}/>
            <div className="plan">
                {settings.meters.map((meter) => {
                    const state   = runtime.history.getState(meter.id);
                    const last    = runtime.history.getReadings(meter.id, 1)[0] ?? null;
                    const planned = runtime.scheduler.status(meter.id);

                    return (
                        <Link key={meter.id} className="tile span-2 md-span-2 xl-span-2" href={`/meters/${meter.id}`}>
                            <IconArrowUpRight className="tile-corner" size={20} stroke={2} aria-hidden="true"/>
                            <span className="tile-label">{meter.name}</span>
                            <StatusBadge status={last?.status ?? null}/>
                            <span className="tile-number meter-value">
                                {ValueFormat.format(state?.value ?? null, meter.homeAssistant.precision, locale)} <small>{meter.homeAssistant.unit}</small>
                            </span>
                            <span className="small muted">
                                {last === null ? t('No reading yet') : t('Last reading {time}', {time: format.relativeTime(new Date(last.time), new Date())})}
                                {meter.enabled === false ? ` · ${t('off')}` : ''}
                                {planned.nextRun === null ? '' : ` · ${t('next {time}', {time: format.relativeTime(new Date(planned.nextRun), new Date())})}`}
                            </span>
                        </Link>
                    );
                })}
                {settings.meters.length === 0 ? (
                    <Link className="tile is-signal span-2 md-span-4 xl-span-4" href="/meters/new">
                        <IconArrowUpRight className="tile-corner" size={20} stroke={2} aria-hidden="true"/>
                        <span className="tile-label">{t('Start')}</span>
                        <h2>{t('Add your first meter')}</h2>
                        <p>{t('Enter the snapshot URL of the camera, then draw the regions of the digits on the picture')}</p>
                    </Link>
                ) : null}
                <Link className={mqtt.connected ? 'tile is-dark span-2 md-span-2 xl-span-1' : 'tile span-2 md-span-2 xl-span-1'} href="/mqtt">
                    <IconWifi size={22} stroke={1.75} aria-hidden="true"/>
                    <span className="tile-label">{t('Home Assistant')}</span>
                    <h3>{mqttText}</h3>
                    <span className="small muted">{mqtt.error ?? mqtt.url}</span>
                </Link>
                <Link className="tile span-2 md-span-2 xl-span-1" href="/models">
                    <IconBrain size={22} stroke={1.75} aria-hidden="true"/>
                    <span className="tile-label">{t('Models')}</span>
                    <h3>{modelText}</h3>
                    <span className="small muted">{t('AI-on-the-edge models')}</span>
                </Link>
            </div>
        </>
    );
}
