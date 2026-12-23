'use client';

import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';
import {IconRotateClockwise} from '@tabler/icons-react';
import {useTranslations} from 'next-intl';

interface RegionOrientationPropsInterface {
    layout: MeterLayoutInterface;
    onChange: (next: MeterLayoutInterface) => void;
}

/** 0 to 360 with one decimal; 360 is 0. */
function angle(value: number): number {
    if (Number.isFinite(value) === false) {
        return 0;
    }

    return Math.round((((value % 360) + 360) % 360) * 10) / 10 % 360;
}

// rotation as one angle and mirroring; the picture follows at once in the browser
export default function RegionOrientation({layout, onChange}: RegionOrientationPropsInterface): React.JSX.Element {
    const t      = useTranslations('regions');
    const rotate = (value: number): void => onChange({...layout, rotation: angle(value)});

    return (
        <section className="inspector-group">
            <span className="eyebrow">{t('Orientation')}</span>
            <div className="cluster">
                <label className="field" style={{flex: 1}}>
                    <span className="field-hint">{t('Rotation in degrees')}</span>
                    <input className="input" type="number" step={0.1} min={0} max={359.9} value={layout.rotation} onChange={(event) => rotate(Number(event.target.value))}/>
                </label>
                <button type="button" className="button is-small" onClick={() => rotate(layout.rotation - 0.1)} aria-label={t('A tenth of a degree less')}>−0.1</button>
                <button type="button" className="button is-small" onClick={() => rotate(layout.rotation + 0.1)} aria-label={t('A tenth of a degree more')}>+0.1</button>
                <button type="button" className="button is-small" onClick={() => rotate(layout.rotation + 90)} title={t('Turn by 90°')} aria-label={t('Turn by 90°')}><IconRotateClockwise size={16}/></button>
            </div>
            <span className="range-field">
                <input type="range" min={0} max={359.9} step={0.1} value={layout.rotation} aria-label={t('Rotation')} onChange={(event) => rotate(Number(event.target.value))}/>
                <output>{layout.rotation.toFixed(1)}°</output>
            </span>
            <div className="cluster">
                <label className="check"><input type="checkbox" checked={layout.mirrorHorizontal} onChange={(event) => onChange({...layout, mirrorHorizontal: event.target.checked})}/><span className="small">{t('Mirror horizontally')}</span></label>
                <label className="check"><input type="checkbox" checked={layout.mirrorVertical} onChange={(event) => onChange({...layout, mirrorVertical: event.target.checked})}/><span className="small">{t('Mirror vertically')}</span></label>
            </div>
            {layout.references.length > 0 ? <span className="small muted">{t('After turning or mirroring, the references are cut anew from this picture on save')}</span> : null}
        </section>
    );
}
