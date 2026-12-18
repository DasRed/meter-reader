'use client';

import previewMeterSettings from '@/action/previewMeterSettings';
import previewSnapshot from '@/action/previewSnapshot';
import ReadingPicture from '@/component/meter/ReadingPicture';
import PreviewSourceEnum from '@/enum/PreviewSourceEnum';
import RegionKindEnum from '@/enum/RegionKindEnum';
import type RegionInterface from '@/model/meter/RegionInterface';
import type RegisterOptionInterface from '@/model/preview/RegisterOptionInterface';
import type PreviewResultInterface from '@/model/preview/PreviewResultInterface';
import PositionText from '@/service/ui/PositionText';
import {IconLoader2, IconRefresh} from '@tabler/icons-react';
import {useFormatter, useTranslations} from 'next-intl';
import {useCallback, useEffect, useRef, useState} from 'react';

interface MeterPreviewPropsInterface {
    /** Id of the form whose values the preview follows */
    formId: string;
    /** Null while a new meter is created: then only the snapshot URL of the form is shown */
    meterId: string | null;
    regions: RegionInterface[];
    registers: RegisterOptionInterface[];
}

const DELAY = 600;

// live preview next to the settings: every change of the form runs the picture and the recognition again, nothing is stored
export default function MeterPreview({formId, meterId, regions, registers}: MeterPreviewPropsInterface): React.JSX.Element {
    const t                     = useTranslations('preview');
    const readingText           = useTranslations('reading');
    const format                = useFormatter();
    const [source, setSource]   = useState(meterId === null ? PreviewSourceEnum.CAMERA : PreviewSourceEnum.LAST);
    const [result, setResult]   = useState<PreviewResultInterface | null>(null);
    const [busy, setBusy]       = useState(false);
    const request               = useRef(0);
    const lastURL               = useRef('');
    const timer                 = useRef<ReturnType<typeof setTimeout> | null>(null);

    const run = useCallback(async (from: PreviewSourceEnum): Promise<void> => {
        const form = document.getElementById(formId);
        if (form instanceof HTMLFormElement === false) {
            return;
        }

        const data = new FormData(form);
        const url  = String(data.get('url') ?? '');
        if (meterId === null && /^https?:\/\/.+/.test(url) === false) {
            setResult(null);

            return;
        }
        // a new meter only shows the camera: other fields do not need a new picture
        if (meterId === null && url === lastURL.current) {
            return;
        }
        lastURL.current = url;

        const id = ++request.current;
        setBusy(true);
        try {
            const next = meterId === null ? await previewSnapshot(url) : await previewMeterSettings(meterId, data, from);
            if (id === request.current) {
                setResult(next);
            }
        }
        catch (error) {
            if (id === request.current) {
                setResult(null);
                console.error(error);
            }
        }
        finally {
            if (id === request.current) {
                setBusy(false);
            }
        }
    }, [formId, meterId]);

    useEffect(() => {
        const form = document.getElementById(formId);
        if (form === null) {
            return undefined;
        }

        // the first picture right away, after that on every change of the form; a new snapshot only on request
        const first    = setTimeout(() => void run(meterId === null ? PreviewSourceEnum.CAMERA : PreviewSourceEnum.LAST), 0);
        const onChange = (): void => {
            if (timer.current !== null) {
                clearTimeout(timer.current);
            }
            timer.current = setTimeout(() => void run(PreviewSourceEnum.LAST), DELAY);
        };
        form.addEventListener('input', onChange);
        form.addEventListener('change', onChange);

        return () => {
            clearTimeout(first);
            form.removeEventListener('input', onChange);
            form.removeEventListener('change', onChange);
            if (timer.current !== null) {
                clearTimeout(timer.current);
            }
        };
    }, [formId, meterId, run]);

    const choose = (next: PreviewSourceEnum): void => {
        setSource(next);
        void run(next);
    };

    const errorText = (error: string, values: Record<string, string>): string => (readingText.has(error) ? readingText(error, values) : error);
    let empty       = meterId === null ? t('Enter the snapshot URL to see the camera') : t('Loading the picture');
    if (result !== null && result.error !== null) {
        empty = errorText(result.error, result.errorValues);
    }

    let picture = t('No picture yet');
    if (result?.pictureTime !== null && result?.pictureTime !== undefined) {
        picture = t('Camera picture of {time}', {time: format.dateTime(new Date(result.pictureTime), {dateStyle: 'short', timeStyle: 'medium'})});
    }
    else if (result !== null && result.image !== '') {
        picture = t('New camera picture');
    }

    return (
        <aside className="preview" aria-live="polite">
            <div className="preview-head">
                <span className="eyebrow">{t('Live preview')}</span>
                {busy ? <IconLoader2 className="spin" size={18} aria-label={t('Loading')}/> : null}
            </div>
            {meterId === null ? null : (
                <div className="segmented" role="group" aria-label={t('Picture')}>
                    <button type="button" aria-pressed={source === PreviewSourceEnum.LAST} onClick={() => choose(PreviewSourceEnum.LAST)}>{t('Last picture')}</button>
                    <button type="button" aria-pressed={source === PreviewSourceEnum.CAMERA} onClick={() => choose(PreviewSourceEnum.CAMERA)}>
                        <IconRefresh size={16} stroke={2} aria-hidden="true"/>{t('New picture')}
                    </button>
                </div>
            )}
            {result === null || result.image === '' ? (
                <div className="frame preview-empty">
                    <p className="muted small">{empty}</p>
                </div>
            ) : (
                <div className="frame">
                    <ReadingPicture alt={t('Camera picture with the settings of the form')} src={result.image} width={result.width} height={result.height} regions={regions} results={result.regions.map((region) => ({...region, kind: regions.find((entry) => entry.id === region.regionId)?.kind ?? RegionKindEnum.DIGIT}))}/>
                </div>
            )}
            <span className="meta">{picture}</span>
            {meterId === null || result === null ? null : (
                <dl className="stats">
                    {result.registers.map((entry) => (
                        <div key={entry.registerId}>
                            <dt>{registers.length > 1 ? registers.find((register) => register.id === entry.registerId)?.label ?? entry.registerId : t('Read')}</dt>
                            <dd className="mono">{entry.text ?? '–'}</dd>
                            {entry.error === null ? null : <span className="small" style={{color: 'var(--danger)'}}>{errorText(entry.error, entry.errorValues)}</span>}
                        </div>
                    ))}
                    <div>
                        {result.registers.length === 0 ? <dt>{t('Read')}</dt> : null}
                        {result.error === null ? null : <span className="small" style={{color: 'var(--danger)'}}>{errorText(result.error, result.errorValues)}</span>}
                        <span className="small muted">{Math.round(result.durationMs)} ms</span>
                    </div>
                </dl>
            )}
            {result === null || result.regions.length === 0 ? null : (
                <div className={registers.length > 1 ? 'digit-groups' : undefined}>
                    {(registers.length > 1 ? registers : [{id: '', label: ''}]).map((register) => {
                        const own = result.regions.filter((region) => register.id === '' || (regions.find((entry) => entry.id === region.regionId)?.register ?? registers[0].id) === register.id);

                        return own.length === 0 ? null : (
                            <div key={register.id} className="stack">
                                {register.label === '' ? null : <span className="eyebrow">{register.label}</span>}
                                <div className="digits">
                                    {own.map((region) => (
                                        <div key={region.regionId} className={region.value === null ? 'digit is-unreadable' : 'digit'}>
                                            <img src={region.image} alt=""/>
                                            <strong>{region.digit ?? 'N'}</strong>
                                            <span>{PositionText.of(region.value)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </aside>
    );
}
