'use client';

import EditorBoxKindEnum from '@/enum/EditorBoxKindEnum';
import RegionKindEnum from '@/enum/RegionKindEnum';
import type RectangleInterface from '@/model/image/RectangleInterface';
import type EditorBoxInterface from '@/model/preview/EditorBoxInterface';
import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';
import type PreviewRegionInterface from '@/model/preview/PreviewRegionInterface';
import {IconArrowDown, IconArrowUp, IconCopy, IconTrash} from '@tabler/icons-react';
import {useTranslations} from 'next-intl';

interface RegionPanelPropsInterface {
    boxes: EditorBoxInterface[];
    layout: MeterLayoutInterface;
    onArea: (id: string, area: RectangleInterface) => void;
    onChange: (layout: MeterLayoutInterface) => void;
    onDuplicate: (id: string) => void;
    onMove: (id: string, direction: -1 | 1) => void;
    onRegister: (id: string, register: string) => void;
    onRemove: (id: string) => void;
    onSelect: (id: string) => void;
    results: PreviewRegionInterface[];
    selected: string | null;
}

const KEYS = ['x', 'y', 'width', 'height'] as const;

// list of the regions and references, with the numbers of the selected one
export default function RegionPanel({boxes, layout, onArea, onChange, onDuplicate, onMove, onRegister, onRemove, onSelect, results, selected}: RegionPanelPropsInterface): React.JSX.Element {
    const t      = useTranslations('regions');
    const box    = boxes.find((entry) => entry.id === selected);
    const region = layout.regions.find((entry) => entry.id === selected);

    const rename = (name: string): void => onChange({...layout, regions: layout.regions.map((entry) => (entry.id === selected ? {...entry, name} : entry))});
    const turn   = (counterClockwise: boolean): void => onChange({...layout, regions: layout.regions.map((entry) => (entry.id === selected ? {...entry, counterClockwise} : entry))});
    const kind   = (value: RegionKindEnum): void => onChange({...layout, regions: layout.regions.map((entry) => (entry.id === selected ? {...entry, kind: value} : entry))});

    return (
        <div className="stack">
            {box === undefined ? <p className="small muted">{t('Click a box to change it, or choose what to draw and drag on the picture')}</p> : (
                <div className="stack" style={{gap: '0.6rem'}}>
                    <div className="number-grid">
                        {KEYS.map((key) => (
                            <label key={key} className="field">
                                <span className="field-hint">{t(key)}</span>
                                <input className="input" type="number" value={box[key]} onChange={(event) => onArea(box.id, {height: box.height, width: box.width, x: box.x, y: box.y, [key]: Number(event.target.value)})}/>
                            </label>
                        ))}
                    </div>
                    {region === undefined ? null : (
                        <>
                            <label className="field">
                                <span className="field-hint">{t('Name')}</span>
                                <input className="input" value={region.name} onChange={(event) => rename(event.target.value)}/>
                            </label>
                            {layout.registers.length > 1 ? (
                                <label className="field">
                                    <span className="field-hint">{t('Register')}</span>
                                    <select className="select" value={region.register} onChange={(event) => onRegister(region.id, event.target.value)}>
                                        {layout.registers.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                                    </select>
                                </label>
                            ) : null}
                            <label className="field">
                                <span className="field-hint">{t('Kind')}</span>
                                <select className="select" value={region.kind} onChange={(event) => kind(event.target.value as RegionKindEnum)}>
                                    <option value={RegionKindEnum.DIGIT}>{t('Digit roll')}</option>
                                    <option value={RegionKindEnum.ANALOG}>{t('Pointer')}</option>
                                </select>
                            </label>
                            {region.kind === RegionKindEnum.ANALOG ? (
                                <label className="check">
                                    <input type="checkbox" checked={region.counterClockwise} onChange={(event) => turn(event.target.checked)}/>
                                    <span className="small">{t('Scale runs counter clockwise')}</span>
                                </label>
                            ) : null}
                        </>
                    )}
                    <div className="cluster">
                        {region === undefined ? null : (
                            <>
                                <button type="button" className="button is-small" onClick={() => onMove(box.id, -1)} title={t('Earlier position')} aria-label={t('Earlier position')}><IconArrowUp size={16}/></button>
                                <button type="button" className="button is-small" onClick={() => onMove(box.id, 1)} title={t('Later position')} aria-label={t('Later position')}><IconArrowDown size={16}/></button>
                                <button type="button" className="button is-small" onClick={() => onDuplicate(box.id)}><IconCopy size={16}/>{t('Copy to the right')}</button>
                            </>
                        )}
                        <button type="button" className="button is-small is-danger" onClick={() => onRemove(box.id)}><IconTrash size={16}/>{t('Remove')}</button>
                    </div>
                </div>
            )}
            <ul className="region-list" aria-label={t('Regions and references')}>
                {boxes.map((entry) => {
                    const result = results.find((found) => found.regionId === entry.id);

                    return (
                        <li key={entry.id} aria-current={entry.id === selected ? 'true' : undefined}>
                            <button type="button" className="region-pick" onClick={() => onSelect(entry.id)}>
                                {result === undefined ? <span className="chip">{entry.label}</span> : <img src={result.image} alt="" width={40} style={{borderRadius: '0.3rem'}}/>}
                                <span className="small">
                                    {entry.kind === EditorBoxKindEnum.REFERENCE ? t('Reference {label}', {label: entry.label}) : `${layout.registers.length > 1 ? `${entry.label} ` : ''}${layout.regions.find((item) => item.id === entry.id)?.name ?? ''}`}
                                    <span className="muted mono"> {entry.x},{entry.y} {entry.width}×{entry.height}</span>
                                </span>
                                <span className="mono">{result === undefined ? '' : `${result.digit ?? 'N'}`}</span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
