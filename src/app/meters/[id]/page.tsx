import deleteMeter from '@/action/deleteMeter';
import readMeterNow from '@/action/readMeterNow';
import setMeterValue from '@/action/setMeterValue';
import HistoryChart from '@/component/meter/HistoryChart';
import MeterHeader from '@/component/meter/MeterHeader';
import ReadingError from '@/component/meter/ReadingError';
import ReadingPicture from '@/component/meter/ReadingPicture';
import StatusBadge from '@/component/meter/StatusBadge';
import ConfirmButton from '@/component/ui/ConfirmButton';
import Notice from '@/component/ui/Notice';
import SubmitButton from '@/component/ui/SubmitButton';
import getRuntime from '@/lib/getRuntime';
import JPEGSize from '@/service/ui/JPEGSize';
import ValueFormat from '@/service/ui/ValueFormat';
import {IconCamera, IconTrash} from '@tabler/icons-react';
import type {Metadata} from 'next';
import {getFormatter, getLocale, getTranslations} from 'next-intl/server';
import Link from 'next/link';
import {notFound} from 'next/navigation';

interface PagePropsInterface {
    params: Promise<{id: string}>;
    searchParams: Promise<{error?: string; reading?: string; saved?: string}>;
}

export async function generateMetadata({params}: PagePropsInterface): Promise<Metadata> {
    const meter = await getRuntime().settings.getMeter((await params).id);

    return {title: meter?.name ?? 'Meter'};
}

export default async function MeterPage({params, searchParams}: PagePropsInterface): Promise<React.JSX.Element> {
    const {id}                    = await params;
    const {error, reading, saved} = await searchParams;
    const runtime                 = getRuntime();
    const settings                = await runtime.settings.get();
    const meter                   = settings.meters.find((entry) => entry.id === id) ?? null;
    if (meter === null) {
        notFound();
    }

    const t         = await getTranslations('meter');
    const format    = await getFormatter();
    const locale    = await getLocale();
    const decimals  = meter.homeAssistant.precision;
    const state     = runtime.history.getState(id);
    const readings  = runtime.history.getReadings(id, 50);
    const latest    = readings[0] ?? null;
    const shown     = (reading === undefined ? null : runtime.history.getReading(id, Number(reading))) ?? readings.find((entry) => entry.image !== null) ?? null;
    const processed = shown?.image === null || shown === null ? null : await runtime.images.readReading(id, shown.image, 'processed');
    const size      = processed === null ? null : JPEGSize.of(processed);
    const series    = runtime.history.getSeries(id, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());
    const planned   = runtime.scheduler.status(id);
    const dateTime  = (time: string): string => format.dateTime(new Date(time), {dateStyle: 'short', timeStyle: 'medium'});

    let schedule = t('Not scheduled: enable the meter, enter the URL and draw regions');
    if (settings.general.schedulerEnabled === false) {
        schedule = t('The scheduler is off, readings only on request');
    }
    else if (planned.nextRun !== null) {
        schedule = t('Next reading {time}', {time: format.relativeTime(new Date(planned.nextRun), new Date())});
    }

    return (
        <>
            <MeterHeader current="overview" meter={meter}/>
            <Notice error={error} saved={saved}/>
            <div className="plan">
                <section className="tile is-dark span-2 md-span-2 xl-span-2">
                    <span className="tile-label">{t('Current value')}</span>
                    <span className="tile-number meter-value">{ValueFormat.format(state?.value ?? null, decimals, locale)} <small>{meter.homeAssistant.unit}</small></span>
                    <span className="small">{state === null ? t('No accepted value yet') : t('Accepted {time}', {time: dateTime(state.time)})}</span>
                </section>
                <section className="tile span-2 md-span-2 xl-span-2">
                    <span className="tile-label">{t('Last reading')}</span>
                    <StatusBadge status={latest?.status ?? null}/>
                    {latest === null ? null : (
                        <>
                            <span className="meter-value">{latest.text ?? '–'}</span>
                            <span className="small muted">{dateTime(latest.time)} · {Math.round(latest.durationMs)} ms</span>
                            <span className="small"><ReadingError error={latest.error} values={latest.errorValues}/></span>
                        </>
                    )}
                    <span className="small muted">{schedule}</span>
                </section>
                <section className="tile span-2 md-span-4 xl-span-2 stack">
                    <form action={readMeterNow}>
                        <input type="hidden" name="meterId" value={id}/>
                        <SubmitButton><IconCamera size={18} stroke={1.75} aria-hidden="true"/>{t('Read now')}</SubmitButton>
                    </form>
                    <form id="value" action={setMeterValue} className="stack" style={{gap: '0.4rem'}}>
                        <input type="hidden" name="meterId" value={id}/>
                        <label className="field-label" htmlFor="meter-value">{t('Set value by hand')}</label>
                        <div className="cluster" style={{flexWrap: 'nowrap'}}>
                            <input id="meter-value" className="input" name="value" inputMode="decimal" placeholder={state === null ? '793.106' : state.value.toFixed(decimals)}/>
                            <SubmitButton className="button">{t('Set')}</SubmitButton>
                        </div>
                        <span className="field-hint">{t('Becomes the base for the plausibility check, for example after installing')}</span>
                    </form>
                </section>
                <section className="tile is-compact span-full xl-span-4">
                    <span className="tile-label">{shown === null ? t('Picture') : t('Picture of {time}', {time: dateTime(shown.time)})}</span>
                    {shown !== null && processed !== null && size !== null ? (
                        <ReadingPicture alt={t('Processed picture')} src={`/api/meters/${id}/readings/${shown.image}/processed`} width={size.width} height={size.height} regions={meter.recognition.regions} results={shown.regions}/>
                    ) : <p className="muted">{t('No picture stored yet')}</p>}
                    {shown?.image === null || shown === null ? null : (
                        <div className="cluster small">
                            <a href={`/api/meters/${id}/readings/${shown.image}/raw`} target="_blank" rel="noreferrer">{t('Camera picture')}</a>
                            <a href={`/api/meters/${id}/readings/${shown.image}/processed`} target="_blank" rel="noreferrer">{t('Processed picture')}</a>
                        </div>
                    )}
                </section>
                <section className="tile is-compact span-full xl-span-2">
                    <span className="tile-label">{t('Positions')}</span>
                    <div className="digits">
                        {(shown?.regions ?? []).map((region, index) => (
                            <div key={region.regionId} className={region.value === null ? 'digit is-unreadable' : 'digit'} title={meter.recognition.regions[index]?.name}>
                                <strong>{region.digit ?? 'N'}</strong>
                                <span>{region.value === null ? '–' : region.value.toFixed(1)}</span>
                                <span>{region.confidence === null ? '' : `${Math.round(region.confidence * 100)} %`}</span>
                            </div>
                        ))}
                    </div>
                    {shown?.alignment === null || shown === undefined || shown === null ? null : (
                        <span className="small muted">{t('Alignment: {x} / {y} px, {angle}°', {angle: shown.alignment.angle.toFixed(2), x: shown.alignment.shiftX.toFixed(1), y: shown.alignment.shiftY.toFixed(1)})}</span>
                    )}
                </section>
                <section className="tile is-compact span-full">
                    <span className="tile-label">{t('Last 7 days')}</span>
                    {series.length < 2 ? <p className="muted">{t('Not enough values yet')}</p> : <HistoryChart decimals={decimals} label={t('Last 7 days')} locale={locale} points={series}/>}
                </section>
                <section className="tile is-compact span-full">
                    <span className="tile-label">{t('Readings')}</span>
                    <div className="table-wrap">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>{t('Time')}</th>
                                    <th>{t('Status')}</th>
                                    <th>{t('Read')}</th>
                                    <th>{t('Value')}</th>
                                    <th>{t('Per minute')}</th>
                                    <th>{t('Note')}</th>
                                    <th>{t('Picture')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {readings.map((entry) => (
                                    <tr key={entry.id}>
                                        <td className="mono small">{dateTime(entry.time)}</td>
                                        <td><StatusBadge status={entry.status}/></td>
                                        <td className="mono">{entry.text ?? '–'}</td>
                                        <td className="mono">{ValueFormat.format(entry.value, decimals, locale)}</td>
                                        <td className="mono small">{entry.rate === null ? '–' : entry.rate.toFixed(4)}</td>
                                        <td className="small"><ReadingError error={entry.error} values={entry.errorValues}/></td>
                                        <td>{entry.image === null ? null : <Link className="small" href={`/meters/${id}?reading=${entry.id}`}>{t('Show')}</Link>}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
                <section className="tile is-compact span-full">
                    <span className="tile-label">{t('Danger zone')}</span>
                    <form action={deleteMeter} className="cluster">
                        <input type="hidden" name="meterId" value={id}/>
                        <ConfirmButton className="button is-danger" question={t('Delete the meter with all readings and pictures?')}>
                            <IconTrash size={18} stroke={1.75} aria-hidden="true"/>{t('Delete meter')}
                        </ConfirmButton>
                        <span className="small muted">{t('The entities in Home Assistant are removed as well')}</span>
                    </form>
                </section>
            </div>
        </>
    );
}
