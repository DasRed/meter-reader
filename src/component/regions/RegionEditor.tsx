'use client';

import previewLayout from '@/action/previewLayout';
import saveLayout from '@/action/saveLayout';
import RegionPanel from '@/component/regions/RegionPanel';
import RegionStage from '@/component/regions/RegionStage';
import EditorBoxKindEnum from '@/enum/EditorBoxKindEnum';
import type ImageAdjustmentInterface from '@/model/image/ImageAdjustmentInterface';
import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';
import type PreviewResultInterface from '@/model/preview/PreviewResultInterface';
import LayoutEditor from '@/service/regions/LayoutEditor';
import {IconCamera, IconDeviceFloppy, IconLoader2, IconRotateClockwise} from '@tabler/icons-react';
import {nanoid} from 'nanoid';
import {useFormatter, useTranslations} from 'next-intl';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';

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

// picture of the camera with the draft settings; regions and references are drawn on it, the recognition runs on every change
export default function RegionEditor({initial}: RegionEditorPropsInterface): React.JSX.Element {
    const t                         = useTranslations('regions');
    const readingText               = useTranslations('reading');
    const format                    = useFormatter();
    const [layout, setLayout]       = useState(initial);
    const [register, setRegister]   = useState(initial.registers[0]?.id ?? '');
    const [selected, setSelected]   = useState<string | null>(null);
    const [drawing, setDrawing]     = useState<EditorBoxKindEnum | null>(null);
    const [preview, setPreview]     = useState<PreviewResultInterface | null>(null);
    const [busy, setBusy]           = useState(false);
    const [message, setMessage]     = useState<{error: boolean; text: string} | null>(null);
    const [dirty, setDirty]         = useState(false);
    const request                   = useRef(0);
    const boxes                     = useMemo(() => LayoutEditor.boxes(layout), [layout]);
    const several                   = layout.registers.length > 1;

    // choosing a region also chooses its register for the next one drawn
    const select = (id: string | null): void => {
        setSelected(id);
        const region = layout.regions.find((entry) => entry.id === id);
        if (region !== undefined) {
            setRegister(region.register);
        }
    };

    const run = useCallback(async (current: MeterLayoutInterface, refresh: boolean): Promise<void> => {
        const number = ++request.current;
        setBusy(true);
        try {
            const result = await previewLayout(current, refresh);
            if (number === request.current) {
                setPreview(result);
            }
        }
        catch (error) {
            setMessage({error: true, text: error instanceof Error ? error.message : String(error)});
        }
        finally {
            if (number === request.current) {
                setBusy(false);
            }
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => void run(layout, false), 700);

        return () => clearTimeout(timer);
    }, [layout, run]);

    const change = (next: MeterLayoutInterface): void => {
        setLayout(next);
        setDirty(true);
        setMessage(null);
    };

    const save = async (): Promise<void> => {
        setBusy(true);
        const error = await saveLayout(layout);
        setBusy(false);
        if (error === null) {
            setLayout({...layout, capture: []});
            setDirty(false);
        }
        setMessage(error === null ? {error: false, text: t('Saved')} : {error: true, text: error});
    };

    const adjust = (key: keyof ImageAdjustmentInterface, value: boolean | number): void => change({...layout, adjustment: {...layout.adjustment, [key]: value}});

    const drawButton = (kind: EditorBoxKindEnum, label: string): React.JSX.Element => (
        <button type="button" className={drawing === kind ? 'button is-small is-primary' : 'button is-small'} aria-pressed={drawing === kind} onClick={() => setDrawing(drawing === kind ? null : kind)}>{label}</button>
    );

    return (
        <div className="editor">
            <section className="editor-work">
                <div className="cluster">
                    {drawButton(EditorBoxKindEnum.DIGIT, t('Draw digit'))}
                    {drawButton(EditorBoxKindEnum.ANALOG, t('Draw pointer'))}
                    {drawButton(EditorBoxKindEnum.REFERENCE, t('Draw reference'))}
                    <span className="small muted">{drawing === null ? t('Drag boxes to move them, the corner to resize') : t('Drag on the picture to draw')}</span>
                </div>
                {preview === null || preview.image === '' ? (
                    <div className="frame editor-empty">
                        {busy ? <IconLoader2 className="spin" size={28} aria-label={t('Loading')}/> : <p className="muted">{preview?.errorValues.message ?? t('No picture')}</p>}
                    </div>
                ) : (
                    <RegionStage
                        boxes={boxes}
                        drawing={drawing}
                        height={preview.height}
                        image={preview.image}
                        imageAlt={t('Camera picture with the draft settings')}
                        onChange={(id, area) => change(LayoutEditor.update(layout, id, area))}
                        onCreate={(kind, area) => {
                            const id = newId();
                            change(LayoutEditor.add(layout, kind, area, id, register));
                            setSelected(id);
                            setDrawing(null);
                        }}
                        onSelect={select}
                        selected={selected}
                        width={preview.width}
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
                    {preview === null ? null : <span className="small muted">{Math.round(preview.durationMs)} ms</span>}
                    {preview === null || preview.pictureTime === null ? null : <span className="small" style={{color: 'var(--warning)'}}>{t('The camera does not answer; this is the picture of {time}', {time: format.dateTime(new Date(preview.pictureTime), {dateStyle: 'short', timeStyle: 'medium'})})}</span>}
                    {preview?.alignment === null || preview === null ? null : <span className="small muted">{t('Shift {x} / {y} px, {angle}°', {angle: preview.alignment.angle.toFixed(2), x: preview.alignment.shiftX.toFixed(1), y: preview.alignment.shiftY.toFixed(1)})}</span>}
                </div>
            </section>
            <aside className="inspector">
                <section className="inspector-group">
                    <div className="cluster">
                        <button type="button" className="button is-primary" onClick={() => void save()} disabled={busy}>
                            <IconDeviceFloppy size={18}/>{t('Save')}
                        </button>
                        <button type="button" className="button" onClick={() => void run(layout, true)} disabled={busy}>
                            <IconCamera size={18}/>{t('New picture')}
                        </button>
                        {busy ? <IconLoader2 className="spin" size={20} aria-label={t('Loading')}/> : null}
                    </div>
                    {dirty ? <span className="small muted">{t('Unsaved changes')}</span> : null}
                    {message === null ? null : <div className={message.error ? 'notice is-error' : 'notice is-success'} role="status">{message.text}</div>}
                </section>
                <section className="inspector-group">
                    <span className="eyebrow">{t('Orientation')}</span>
                    <div className="cluster">
                        <label className="field" style={{flex: 1}}>
                            <span className="field-hint">{t('Rotation')}</span>
                            <select className="select" value={layout.rotation} onChange={(event) => change({...layout, rotation: Number(event.target.value)})}>
                                {[0, 90, 180, 270].map((degrees) => <option key={degrees} value={degrees}>{degrees}°</option>)}
                            </select>
                        </label>
                        <label className="field" style={{flex: 1}}>
                            <span className="field-hint">{t('Fine rotation')}</span>
                            <input className="input" type="number" step={0.1} min={-45} max={45} value={layout.fineRotation} onChange={(event) => change({...layout, fineRotation: Number(event.target.value)})}/>
                        </label>
                        <button type="button" className="button is-small" onClick={() => change({...layout, rotation: (layout.rotation + 90) % 360})} title={t('Turn by 90°')} aria-label={t('Turn by 90°')}><IconRotateClockwise size={16}/></button>
                    </div>
                    <span className="range-field">
                        <input type="range" min={-45} max={45} step={0.1} value={layout.fineRotation} aria-label={t('Fine rotation')} onChange={(event) => change({...layout, fineRotation: Number(event.target.value)})}/>
                        <output>{layout.fineRotation.toFixed(1)}°</output>
                    </span>
                    <div className="cluster">
                        <label className="check"><input type="checkbox" checked={layout.mirrorHorizontal} onChange={(event) => change({...layout, mirrorHorizontal: event.target.checked})}/><span className="small">{t('Mirror horizontally')}</span></label>
                        <label className="check"><input type="checkbox" checked={layout.mirrorVertical} onChange={(event) => change({...layout, mirrorVertical: event.target.checked})}/><span className="small">{t('Mirror vertically')}</span></label>
                    </div>
                </section>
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
