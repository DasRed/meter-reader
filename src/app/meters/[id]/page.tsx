import deleteReadings from '@/action/deleteReadings';
import readMeterNow from '@/action/readMeterNow';
import setMeterValue from '@/action/setMeterValue';
import HistoryChart from '@/component/meter/HistoryChart';
import MeterHeader from '@/component/meter/MeterHeader';
import ReadingError from '@/component/meter/ReadingError';
import ReadingPicture from '@/component/meter/ReadingPicture';
import ReadingsPager from '@/component/meter/ReadingsPager';
import StatusBadge from '@/component/meter/StatusBadge';
import ConfirmButton from '@/component/ui/ConfirmButton';
import Notice from '@/component/ui/Notice';
import Section from '@/component/ui/Section';
import SubmitButton from '@/component/ui/SubmitButton';
import getRuntime from '@/lib/getRuntime';
import MeterDecimals from '@/service/reading/MeterDecimals';
import JPEGSize from '@/service/ui/JPEGSize';
import PositionText from '@/service/ui/PositionText';
import RegisterName from '@/service/ui/RegisterName';
import ValueFormat from '@/service/ui/ValueFormat';
import {IconCamera, IconTrash} from '@tabler/icons-react';
import type {Metadata} from 'next';
import {getFormatter, getLocale, getTranslations} from 'next-intl/server';
import Link from 'next/link';
import {notFound} from 'next/navigation';

const PAGE_SIZES = [10, 25, 50, 100] as const;

interface PagePropsInterface {
    params: Promise<{id: string}>;
    searchParams: Promise<{error?: string; page?: string; reading?: string; saved?: string; size?: string}>;
}

export async function generateMetadata({params}: PagePropsInterface): Promise<Metadata> {
    const meter = await getRuntime().settings.getMeter((await params).id);

    return {title: meter?.name ?? 'Meter'};
}

export default async function MeterPage({params, searchParams}: PagePropsInterface): Promise<React.JSX.Element> {
    const {id}                    = await params;
    const {error, page: pageParam, reading, saved, size: sizeParam} = await searchParams;
    const runtime                 = getRuntime();
    const settings                = await runtime.settings.get();
    const meter                   = settings.meters.find((entry) => entry.id === id) ?? null;
    if (meter === null) {
        notFound();
    }

    const t         = await getTranslations('meter');
    const format    = await getFormatter();
    const locale    = await getLocale();
    const several   = meter.registers.length > 1;
    const since     = new Date(Date.now() - meter.historyDays * 24 * 60 * 60 * 1000).toISOString();
    const registers = meter.registers.map((register, index) => ({
        decimals: Math.min(meter.homeAssistant.precision, MeterDecimals.of(meter, register)),
        id:       register.id,
        label:    RegisterName.of(register, index, (number) => t('Register {number}', {number})),
        series:   runtime.history.getSeries(id, register.id, since),
        state:    runtime.history.getState(id, register.id),
    }));
    const byId      = new Map(registers.map((register) => [register.id, register]));
    const readings  = runtime.history.getReadings(id, 50);
    const pageSize  = PAGE_SIZES.find((entry) => entry === Number(sizeParam)) ?? 25;
    const total     = runtime.history.countReadings(id);
    const pages     = Math.max(1, Math.ceil(total / pageSize));
    const page      = Math.min(pages, Math.max(1, Math.floor(Number(pageParam)) || 1));
    const rows      = runtime.history.getReadings(id, pageSize, null, (page - 1) * pageSize);
    const latest    = readings[0] ?? null;
    const shown     = (reading === undefined ? null : runtime.history.getReading(id, Number(reading))) ?? readings.find((entry) => entry.image !== null) ?? null;
    const processed = shown?.image === null || shown === null ? null : await runtime.images.readReading(id, shown.image, 'processed');
    const size      = processed === null ? null : JPEGSize.of(processed);
    const planned   = runtime.scheduler.status(id);
    const dateTime  = (time: string): string => format.dateTime(new Date(time), {dateStyle: 'short', timeStyle: 'medium'});
    const prefix    = (registerId: string): string => (several ? `${byId.get(registerId)?.label ?? registerId}: ` : '');
    const results   = (shown?.regions ?? []).map((region, index) => ({index, region}));
    const positions = several
                      ? registers.map((register) => ({label: register.label, registerId: register.id, regions: results.filter(({index}) => (meter.recognition.regions[index]?.register ?? registers[0].id) === register.id)})).filter((group) => group.regions.length > 0)
                      : [{label: '', registerId: registers[0].id, regions: results}];

    let schedule = t('Not scheduled: enable the meter, enter the URL and draw regions');
    if (settings.general.schedulerEnabled === false) {
        schedule = t('The scheduler is off, readings only on request');
    }
    else if (planned.nextRun !== null) {
        schedule = t('Next reading {time}', {time: format.relativeTime(new Date(planned.nextRun), new Date())});
    }

    return (
        <>
            <MeterHeader current="overview" meter={meter}>
                <form action={readMeterNow}>
                    <input type="hidden" name="meterId" value={id}/>
                    <SubmitButton><IconCamera size={18} stroke={1.75} aria-hidden="true"/>{t('Read now')}</SubmitButton>
                </form>
            </MeterHeader>
            <div className="meter-hero">
                <Notice error={error} saved={saved}/>
                <div className={several ? 'readouts is-several' : 'readouts'}>
                    {registers.map((register) => (
                        <div key={register.id} className="readout">
                            {several ? <span className="readout-label">{register.label}</span> : null}
                            <span className="readout-value">{ValueFormat.format(register.state?.value ?? null, register.decimals, locale)}</span>
                            <span className="readout-unit">{meter.homeAssistant.unit}</span>
                            <span className="readout-note">{register.state === null ? t('No accepted value yet') : t('Accepted {time}', {time: dateTime(register.state.time)})}</span>
                        </div>
                    ))}
                </div>
                <dl className="stats">
                    <div>
                        <dt>{t('Last reading')}</dt>
                        <dd><StatusBadge status={latest?.status ?? null}/></dd>
                        {latest === null || several ? null : <span className="small muted mono">{latest.registers[0]?.text ?? '–'} · {dateTime(latest.time)} · {Math.round(latest.durationMs)} ms</span>}
                        {latest === null || several === false ? null : (
                            <>
                                <span className="register-lines small muted mono">
                                    {latest.registers.map((entry) => (
                                        <span key={entry.registerId} className="register-line">
                                            <span>{byId.get(entry.registerId)?.label ?? entry.registerId}</span>
                                            <span>{entry.text ?? '–'}</span>
                                        </span>
                                    ))}
                                </span>
                                <span className="small muted mono">{dateTime(latest.time)} · {Math.round(latest.durationMs)} ms</span>
                            </>
                        )}
                        {latest === null ? null : <span className="small"><ReadingError error={latest.error} values={latest.errorValues}/></span>}
                        {(latest?.registers ?? []).filter((entry) => entry.error !== null).map((entry) => (
                            <span key={entry.registerId} className="small">{prefix(entry.registerId)}<ReadingError error={entry.error} values={entry.errorValues}/></span>
                        ))}
                    </div>
                    <div>
                        <dt>{t('Schedule')}</dt>
                        <dd className="small">{schedule}</dd>
                    </div>
                </dl>
            </div>
            <div className="section-pair">
                <Section index={1} title={t('Picture')} description={shown === null ? undefined : t('Picture of {time}', {time: dateTime(shown.time)})}>
                    {shown !== null && processed !== null && size !== null ? (
                        <div className="frame is-picture" style={{'--ratio': size.width / size.height} as React.CSSProperties}>
                            <ReadingPicture alt={t('Processed picture')} src={`/api/meters/${id}/readings/${shown.image}/processed`} width={size.width} height={size.height} regions={meter.recognition.regions} results={shown.regions}/>
                        </div>
                    ) : <p className="muted">{t('No picture stored yet')}</p>}
                    <div className={several ? 'digit-groups' : undefined}>
                        {positions.map((group) => (
                            <div key={group.registerId} className="stack">
                                {several ? <span className="eyebrow">{group.label}</span> : null}
                                <div className="digits" aria-label={several ? `${t('Positions')} ${group.label}` : t('Positions')}>
                                    {group.regions.map(({index, region}) => (
                                        <div key={region.regionId} className={region.value === null ? 'digit is-unreadable' : 'digit'} title={meter.recognition.regions[index]?.name}>
                                            <strong>{region.digit ?? 'N'}</strong>
                                            <span>{PositionText.of(region.value)}</span>
                                            <span>{region.confidence === null ? '' : `${Math.round(region.confidence * 100)} %`}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="cluster small">
                        {shown?.alignment === null || shown === undefined || shown === null ? null : (
                            <span className="meta">{t('Alignment: {x} / {y} px, {angle}°', {angle: shown.alignment.angle.toFixed(2), x: shown.alignment.shiftX.toFixed(1), y: shown.alignment.shiftY.toFixed(1)})}</span>
                        )}
                        {shown?.image === null || shown === null ? null : (
                            <>
                                <a href={`/api/meters/${id}/readings/${shown.image}/raw`} target="_blank" rel="noreferrer">{t('Camera picture')}</a>
                                <a href={`/api/meters/${id}/readings/${shown.image}/processed`} target="_blank" rel="noreferrer">{t('Processed picture')}</a>
                            </>
                        )}
                    </div>
                </Section>
                <Section index={2} title={t('Last {days} days', {days: meter.historyDays})}>
                    {registers.map((register) => (
                        <div key={register.id} className="stack">
                            {several ? <span className="eyebrow">{register.label}</span> : null}
                            {register.series.length < 2 ? <p className="muted">{t('Not enough values yet')}</p> : <HistoryChart decimals={register.decimals} label={`${t('Last {days} days', {days: meter.historyDays})} ${register.label}`} locale={locale} points={register.series}/>}
                        </div>
                    ))}
                </Section>
            </div>
            <Section id="readings" index={3} title={t('Readings')} description={t('Deleted readings only leave meter-reader, Home Assistant keeps its values')} wide>
                <form action={deleteReadings} className="stack">
                    <input type="hidden" name="meterId" value={id}/>
                    <input type="hidden" name="page" value={page}/>
                    <input type="hidden" name="size" value={pageSize}/>
                    {total > PAGE_SIZES[0] ? <ReadingsPager meterId={id} page={page} pages={pages} size={pageSize} sizes={PAGE_SIZES} total={total}/> : null}
                    <div className="table-wrap">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th aria-label={t('Select')}/>
                                    <th>{t('Time')}</th>
                                    <th>{t('Status')}</th>
                                    {several ? <th>{t('Register')}</th> : null}
                                    <th>{t('Read')}</th>
                                    <th>{t('Value')}</th>
                                    <th>{t('Per minute')}</th>
                                    <th>{t('Note')}</th>
                                    <th>{t('Picture')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((entry) => (
                                    <tr key={entry.id}>
                                        <td><input type="checkbox" name="readingId" value={entry.id} aria-label={t('Select reading of {time}', {time: dateTime(entry.time)})}/></td>
                                        <td className="mono small">{dateTime(entry.time)}</td>
                                        <td><StatusBadge status={entry.status}/></td>
                                        {several ? <td className="register-cell small">{entry.registers.map((result) => <div key={result.registerId}>{byId.get(result.registerId)?.label ?? result.registerId}</div>)}</td> : null}
                                        <td className="register-cell mono">{entry.registers.map((result) => <div key={result.registerId}>{result.text ?? '–'}</div>)}</td>
                                        <td className="register-cell mono">{entry.registers.map((result) => <div key={result.registerId}>{ValueFormat.format(result.value, byId.get(result.registerId)?.decimals ?? 0, locale)}</div>)}</td>
                                        <td className="register-cell mono small">{entry.registers.map((result) => <div key={result.registerId}>{result.rate === null ? '–' : result.rate.toFixed(4)}</div>)}</td>
                                        <td className="small">
                                            <ReadingError error={entry.error} values={entry.errorValues}/>
                                            {entry.registers.filter((result) => result.error !== null).map((result) => <div key={result.registerId}>{prefix(result.registerId)}<ReadingError error={result.error} values={result.errorValues}/></div>)}
                                        </td>
                                        <td>{entry.image === null ? null : <Link className="small" href={`/meters/${id}?reading=${entry.id}&page=${page}&size=${pageSize}`}>{t('Show')}</Link>}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {total > PAGE_SIZES[0] ? <ReadingsPager meterId={id} page={page} pages={pages} size={pageSize} sizes={PAGE_SIZES} total={total}/> : null}
                    {rows.length === 0 ? null : (
                        <div className="cluster">
                            <ConfirmButton question={t('Delete the selected readings with their pictures?')}><IconTrash size={16} stroke={1.75} aria-hidden="true"/>{t('Delete selected')}</ConfirmButton>
                        </div>
                    )}
                </form>
            </Section>
            <Section index={4} title={t('Set value by hand')} description={t('Becomes the base for the plausibility check, for example after installing')}>
                <form id="value" action={setMeterValue} className="cluster" style={{flexWrap: 'nowrap', maxWidth: several ? '44rem' : '32rem'}}>
                    <input type="hidden" name="meterId" value={id}/>
                    {several ? (
                        <select className="select" name="registerId" aria-label={t('Register')} style={{maxWidth: '14rem'}}>
                            {registers.map((register) => <option key={register.id} value={register.id}>{register.label}</option>)}
                        </select>
                    ) : <input type="hidden" name="registerId" value={registers[0].id}/>}
                    <input id="meter-value" className="input" name="value" inputMode="decimal" aria-label={t('Set value by hand')} placeholder={registers[0].state === null ? '793.106' : registers[0].state.value.toFixed(registers[0].decimals)}/>
                    <SubmitButton className="button">{t('Set')}</SubmitButton>
                </form>
            </Section>
        </>
    );
}
