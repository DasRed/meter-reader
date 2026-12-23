'use client';

import loadEditorPicture from '@/action/loadEditorPicture';
import previewLayout from '@/action/previewLayout';
import saveLayout from '@/action/saveLayout';
import RegionOrientation from '@/component/regions/RegionOrientation';
import RegionPanel from '@/component/regions/RegionPanel';
import RegionStage from '@/component/regions/RegionStage';
import useLayoutPicture from '@/component/regions/useLayoutPicture';
import EditorBoxKindEnum from '@/enum/EditorBoxKindEnum';
import type ImageAdjustmentInterface from '@/model/image/ImageAdjustmentInterface';
import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';
import type PreviewResultInterface from '@/model/preview/PreviewResultInterface';
import type RGBImage from '@/service/image/RGBImage';
import BrowserPicture from '@/service/regions/BrowserPicture';
import LayoutEditor from '@/service/regions/LayoutEditor';
import {IconCamera, IconDeviceFloppy, IconLoader2} from '@tabler/icons-react';
import {nanoid} from 'nanoid';
import {useFormatter, useTranslations} from 'next-intl';
import {useCallback, useDeferredValue, useEffect, useMemo, useRef, useState} from 'react';

interface RegionEditorPropsInterface {
    initial: MeterLayoutInterface;
}

const SLIDERS: {key: keyof ImageAdjustmentInterface; max: number; min: number; step: number}[] = [
    {key: 'brightness', max: 100, min: -100, step: 1},
    {key: 'contrast', max: 100, min: -100, step: 1},
    {key: 'gamma', max: 5, min: 0.2, step: 0.05},
    {key: 'saturation', max: 100, min: -100, step: 1},
    {key: 'sharpness', max: 100, min: 0, step: 1},
];

const SWITCHES: (keyof ImageAdjustmentInterface)[] = ['autoContrast', 'grayscale', 'invert'];

function newId(): string {
    return nanoid(8);
}

// picture of the camera with the draft settings: turning, aligning and adjusting happen in the browser, the server only
// reads the regions and stores the layout, both on the very picture shown here
export default function RegionEditor({initial}: RegionEditorPropsInterface): React.JSX.Element {
    const t                           = useTranslations('regions');
    const readingText                 = useTranslations('reading');
    const format                      = useFormatter();
    const [layout, setLayout]         = useState(initial);
    const [register, setRegister]     = useState(initial.registers[0]?.id ?? '');
    const [selected, setSelected]     = useState<string | null>(null);
    const [drawing, setDrawing]       = useState<EditorBoxKindEnum | null>(null);
    const [source, setSource]         = useState<{image: string; time: string | null} | null>(null);
    const [bitmap, setBitmap]         = useState<ImageBitmap | null>(null);
    const [templates, setTemplates]   = useState<Map<string, RGBImage>>(new Map());
    const [stored, setStored]         = useState({ids: initial.references.map((reference) => reference.id), version: 0});
    const [preview, setPreview]       = useState<PreviewResultInterface | null>(null);
    const [loading, setLoading]       = useState(true);
    const [reading, setReading]       = useState(false);
    const [saving, setSaving]         = useState(false);
    const [message, setMessage]       = useState<{error: boolean; text: string} | null>(null);
    const [dirty, setDirty]           = useState(false);
    const request                     = useRef(0);
    const shown                       = useDeferredValue(layout);
    const result                      = useLayoutPicture(bitmap, shown, templates);
    const boxes                       = useMemo(() => LayoutEditor.boxes(layout), [layout]);
    const several                     = layout.registers.length > 1;
    const text                        = (value: string): string => (t.has(value) ? t(value) : value);

    // choosing a region also chooses its register for the next one drawn
    const select = (id: string | null): void => {
        setSelected(id);
        const region = layout.regions.find((entry) => entry.id === id);
        if (region !== undefined) {
            setRegister(region.register);
        }
    };

    const fetchPicture = useCallback(async (refresh: boolean): Promise<void> => {
        try {
            const picture = await loadEditorPicture(initial.meterId, refresh);
            if (picture.error === null) {
                setBitmap(await BrowserPicture.decode(picture.image));
                setSource({image: picture.image, time: picture.time});
            }
            else {
                setMessage({error: true, text: picture.error});
            }
        }
        catch (error) {
            setMessage({error: true, text: error instanceof Error ? error.message : String(error)});
        }
        setLoading(false);
    }, [initial.meterId]);

    const load = (refresh: boolean): void => {
        setLoading(true);
        void fetchPicture(refresh);
    };

    useEffect(() => {
        const timer = setTimeout(() => void fetchPicture(false), 0);

        return () => clearTimeout(timer);
    }, [fetchPicture]);

    // the stored pixels of the references, read again after every save
    useEffect(() => {
        let active = true;
        void (async (): Promise<void> => {
            const loaded = new Map<string, RGBImage>();
            for (const id of stored.ids) {
                try {
                    loaded.set(id, BrowserPicture.fromBitmap(await BrowserPicture.decode(`/api/meters/${initial.meterId}/references/${id}?v=${stored.version}`)));
                }
                catch {
                    // a reference without pixels is cut on the next save
                }
            }
            if (active) {
                setTemplates(loaded);
            }
        })();

        return () => {
            active = false;
        };
    }, [initial.meterId, stored]);

    // the recognition runs on the server, a moment after the last change
    useEffect(() => {
        if (source === null) {
            return undefined;
        }

        const timer = setTimeout(() => {
            const number = ++request.current;
            setReading(true);
            void (async (): Promise<void> => {
                try {
                    const answer = await previewLayout(layout, source.image);
                    if (number === request.current) {
                        setPreview(answer);
                    }
                }
                catch (error) {
                    setMessage({error: true, text: error instanceof Error ? error.message : String(error)});
                }
                finally {
                    if (number === request.current) {
                        setReading(false);
                    }
                }
            })();
        }, 500);

        return () => clearTimeout(timer);
    }, [layout, source]);

    const change = (next: MeterLayoutInterface): void => {
        setLayout(next);
        setDirty(true);
        setMessage(null);
    };

    // after turning or mirroring the stored references show something else: they are cut anew on save
    const orient = (next: MeterLayoutInterface): void => {
        const turned = next.rotation !== layout.rotation || next.mirrorHorizontal !== layout.mirrorHorizontal || next.mirrorVertical !== layout.mirrorVertical;
        change(turned ? {...next, capture: [...new Set([...next.capture, ...next.references.map((reference) => reference.id)])]} : next);
    };

    const save = async (): Promise<void> => {
        if (source === null) {
            return;
        }
        setSaving(true);
        const error = await saveLayout(layout, source.image);
        setSaving(false);
        if (error === null) {
            setLayout({...layout, capture: []});
            setStored({ids: layout.references.map((reference) => reference.id), version: stored.version + 1});
            setDirty(false);
        }
        setMessage(error === null ? {error: false, text: t('Saved')} : {error: true, text: text(error)});
    };

    const adjust = (key: keyof ImageAdjustmentInterface, value: boolean | number): void => change({...layout, adjustment: {...layout.adjustment, [key]: value}});

    const drawButton = (kind: EditorBoxKindEnum, label: string): React.JSX.Element => (
        <button type="button" className={drawing === kind ? 'button is-small is-primary' : 'button is-small'} aria-pressed={drawing === kind} onClick={() => setDrawing(drawing === kind ? null : kind)}>{label}</button>
    );

    const alignment = result?.alignment ?? null;

    return (
        <div className="editor">
            <section className="editor-work">
                <div className="cluster">
                    {drawButton(EditorBoxKindEnum.DIGIT, t('Draw digit'))}
                    {drawButton(EditorBoxKindEnum.ANALOG, t('Draw pointer'))}
                    {drawButton(EditorBoxKindEnum.REFERENCE, t('Draw reference'))}
                    <span className="small muted">{drawing === null ? t('Drag boxes to move them, the corner to resize') : t('Drag on the picture to draw')}</span>
                </div>
                {result === null ? (
                    <div className="frame editor-empty">
                        {loading ? <IconLoader2 className="spin" size={28} aria-label={t('Loading')}/> : <p className="muted">{t('No picture')}</p>}
                    </div>
                ) : (
                    <RegionStage
                        boxes={boxes}
                        drawing={drawing}
                        imageAlt={t('Camera picture with the draft settings')}
                        onChange={(id, area) => change(LayoutEditor.update(layout, id, area))}
                        onCreate={(kind, area) => {
                            const id = newId();
                            change(LayoutEditor.add(layout, kind, area, id, register));
                            setSelected(id);
                            setDrawing(null);
                        }}
                        onSelect={select}
                        picture={result.picture}
                        selected={selected}
                    />
                )}
                <div className="cluster">
                    <span className="eyebrow">{t('Result')}</span>
                    {(preview?.registers ?? []).length === 0 ? <strong className="meter-value" style={{fontSize: '1.6rem'}}>–</strong> : null}
                    {(preview?.registers ?? []).map((entry) => (
                        <span key={entry.registerId} className="cluster" style={{gap: '0.5rem'}}>
                            {several ? <span className="small muted">{layout.registers.find((option) => option.id === entry.registerId)?.label}</span> : null}
                            <strong className="meter-value" style={{fontSize: '1.6rem'}}>{entry.text ?? '–'}</strong>
                            {entry.error === null ? null : <span className="small" style={{color: 'var(--danger)'}}>{readingText.has(entry.error) ? readingText(entry.error, entry.errorValues) : entry.error}</span>}
                        </span>
                    ))}
                    {preview?.error === null || preview?.error === undefined ? null : <span className="small" style={{color: 'var(--danger)'}}>{readingText.has(preview.error) ? readingText(preview.error, preview.errorValues) : preview.error}</span>}
                    {reading ? <IconLoader2 className="spin" size={16} aria-label={t('Loading')}/> : null}
                    {preview === null || reading ? null : <span className="small muted">{Math.round(preview.durationMs)} ms</span>}
                    {source === null || source.time === null ? null : <span className="small" style={{color: 'var(--warning)'}}>{t('The camera does not answer; this is the picture of {time}', {time: format.dateTime(new Date(source.time), {dateStyle: 'short', timeStyle: 'medium'})})}</span>}
                    {alignment === null ? null : <span className="small muted">{t('Shift {x} / {y} px, {angle}°', {angle: alignment.angle.toFixed(2), x: alignment.shiftX.toFixed(1), y: alignment.shiftY.toFixed(1)})}</span>}
                </div>
            </section>
            <aside className="inspector">
                <section className="inspector-group">
                    <div className="cluster">
                        <button type="button" className="button is-primary" onClick={() => void save()} disabled={saving || source === null}>
                            <IconDeviceFloppy size={18}/>{t('Save')}
                        </button>
                        <button type="button" className="button" onClick={() => load(true)} disabled={loading}>
                            <IconCamera size={18}/>{t('New picture')}
                        </button>
                        {loading || saving ? <IconLoader2 className="spin" size={20} aria-label={t('Loading')}/> : null}
                    </div>
                    {dirty ? <span className="small muted">{t('Unsaved changes')}</span> : null}
                    {message === null ? null : <div className={message.error ? 'notice is-error' : 'notice is-success'} role="status">{message.text}</div>}
                </section>
                <RegionOrientation layout={layout} onChange={orient}/>
                <section className="inspector-group">
                    <span className="eyebrow">{t('Regions')}</span>
                    {several ? (
                        <label className="field">
                            <span className="field-hint">{t('New regions belong to')}</span>
                            <select className="select" value={register} onChange={(event) => setRegister(event.target.value)}>
                                {layout.registers.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                            </select>
                        </label>
                    ) : null}
                    <div className="cluster">
                        <button type="button" className="button is-small" onClick={() => change(LayoutEditor.sortLeftToRight(layout))}>{t('Sort left to right')}</button>
                        {selected === null ? null : <button type="button" className="button is-small" onClick={() => change(LayoutEditor.sameSize(layout, selected))}>{t('Same size for all')}</button>}
                    </div>
                    <RegionPanel
                        boxes={boxes}
                        layout={layout}
                        onArea={(id, area) => change(LayoutEditor.update(layout, id, area))}
                        onChange={change}
                        onDuplicate={(id) => {
                            const copy = newId();
                            change(LayoutEditor.duplicate(layout, id, copy));
                            setSelected(copy);
                        }}
                        onMove={(id, direction) => change(LayoutEditor.move(layout, id, direction))}
                        onRegister={(id, value) => {
                            change(LayoutEditor.setRegister(layout, id, value));
                            setRegister(value);
                        }}
                        onRemove={(id) => {
                            change(LayoutEditor.remove(layout, id));
                            setSelected(null);
                        }}
                        onSelect={select}
                        results={preview?.regions ?? []}
                        selected={selected}
                    />
                    <label className="check">
                        <input type="checkbox" checked={layout.normalizeRegions} onChange={(event) => change({...layout, normalizeRegions: event.target.checked})}/>
                        <span className="small">{t('Normalize the contrast of every region')}</span>
                    </label>
                    <label className="check">
                        <input type="checkbox" checked={layout.alignmentEnabled} onChange={(event) => change({...layout, alignmentEnabled: event.target.checked})}/>
                        <span className="small">{t('Align with the references')}</span>
                    </label>
                </section>
                <details className="inspector-group">
                    <summary className="eyebrow">{t('Image adjustments')}</summary>
                    {SLIDERS.map((slider) => (
                        <label key={slider.key} className="field">
                            <span className="field-hint">{t(slider.key)}</span>
                            <span className="range-field">
                                <input type="range" min={slider.min} max={slider.max} step={slider.step} value={layout.adjustment[slider.key] as number} onChange={(event) => adjust(slider.key, Number(event.target.value))}/>
                                <output>{String(layout.adjustment[slider.key])}</output>
                            </span>
                        </label>
                    ))}
                    {SWITCHES.map((key) => (
                        <label key={key} className="check">
                            <input type="checkbox" checked={layout.adjustment[key] as boolean} onChange={(event) => adjust(key, event.target.checked)}/>
                            <span className="small">{t(key)}</span>
                        </label>
                    ))}
                </details>
            </aside>
        </div>
    );
}
