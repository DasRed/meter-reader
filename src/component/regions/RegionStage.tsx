'use client';

import EditorBoxKindEnum from '@/enum/EditorBoxKindEnum';
import type RectangleInterface from '@/model/image/RectangleInterface';
import type EditorBoxInterface from '@/model/preview/EditorBoxInterface';
import {useEffect, useRef, useState} from 'react';

interface RegionStagePropsInterface {
    boxes: EditorBoxInterface[];
    /** Kind of box a drag on the free picture creates, null = drags do nothing there */
    drawing: EditorBoxKindEnum | null;
    imageAlt: string;
    onChange: (id: string, area: RectangleInterface) => void;
    onCreate: (kind: EditorBoxKindEnum, area: RectangleInterface) => void;
    onSelect: (id: string | null) => void;
    /** The picture with all settings, drawn in the browser; its size is the frame of the boxes */
    picture: ImageData;
    selected: string | null;
}

interface DragInterface {
    id: string | null;
    mode: 'create' | 'move' | 'resize';
    origin: RectangleInterface;
    startX: number;
    startY: number;
}

const CLASSES: Readonly<Record<EditorBoxKindEnum, string>> = {
    [EditorBoxKindEnum.ANALOG]:    'editor-box is-analog',
    [EditorBoxKindEnum.DIGIT]:     'editor-box',
    [EditorBoxKindEnum.REFERENCE]: 'editor-box is-reference',
};

function normalized(area: RectangleInterface): RectangleInterface {
    return {
        height: Math.abs(area.height),
        width:  Math.abs(area.width),
        x:      area.width < 0 ? area.x + area.width : area.x,
        y:      area.height < 0 ? area.y + area.height : area.y,
    };
}

// the picture with draggable and resizable boxes; coordinates are pixels of the picture
export default function RegionStage({boxes, drawing, imageAlt, onChange, onCreate, onSelect, picture, selected}: RegionStagePropsInterface): React.JSX.Element {
    const svg               = useRef<SVGSVGElement>(null);
    const canvas            = useRef<HTMLCanvasElement>(null);
    const {height, width}   = picture;
    const [drag, setDrag]   = useState<DragInterface | null>(null);
    const [draft, setDraft] = useState<RectangleInterface | null>(null);
    const handle            = Math.max(8, Math.round(width / 90));
    const label             = Math.max(14, Math.round(width / 70));

    const point = (event: React.PointerEvent): {x: number; y: number} => {
        const rect = svg.current?.getBoundingClientRect();
        if (rect === undefined || rect.width === 0) {
            return {x: 0, y: 0};
        }

        return {x: (event.clientX - rect.left) / rect.width * width, y: (event.clientY - rect.top) / rect.height * height};
    };

    const start = (event: React.PointerEvent, id: string | null, mode: DragInterface['mode'], origin: RectangleInterface): void => {
        event.stopPropagation();
        const {x, y} = point(event);
        svg.current?.setPointerCapture(event.pointerId);
        setDrag({id, mode, origin, startX: x, startY: y});
        if (id !== null) {
            onSelect(id);
        }
    };

    const move = (event: React.PointerEvent): void => {
        if (drag === null) {
            return;
        }

        const {x, y} = point(event);
        const dx     = x - drag.startX;
        const dy     = y - drag.startY;
        if (drag.mode === 'create') {
            setDraft({height: dy, width: dx, x: drag.startX, y: drag.startY});
        }
        else if (drag.id !== null && drag.mode === 'move') {
            onChange(drag.id, {...drag.origin, x: Math.round(drag.origin.x + dx), y: Math.round(drag.origin.y + dy)});
        }
        else if (drag.id !== null) {
            onChange(drag.id, {...drag.origin, height: Math.max(4, Math.round(drag.origin.height + dy)), width: Math.max(4, Math.round(drag.origin.width + dx))});
        }
    };

    const end = (): void => {
        if (drag?.mode === 'create' && draft !== null && drawing !== null) {
            const area = normalized(draft);
            if (area.width >= 6 && area.height >= 6) {
                onCreate(drawing, {height: Math.round(area.height), width: Math.round(area.width), x: Math.round(area.x), y: Math.round(area.y)});
            }
        }
        setDrag(null);
        setDraft(null);
    };

    const background = (event: React.PointerEvent): void => {
        if (drawing === null) {
            onSelect(null);

            return;
        }
        const {x, y} = point(event);
        start(event, null, 'create', {height: 0, width: 0, x, y});
    };

    useEffect(() => {
        canvas.current?.getContext('2d')?.putImageData(picture, 0, 0);
    }, [picture]);

    const current = boxes.find((box) => box.id === selected);

    return (
        <div className="editor-stage" style={{cursor: drawing === null ? 'default' : 'crosshair'}}>
            <canvas ref={canvas} role="img" aria-label={imageAlt} width={width} height={height}/>
            <svg ref={svg} viewBox={`0 0 ${width} ${height}`} onPointerDown={background} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
                {current === undefined ? null : (
                    <>
                        <line className="editor-guide" x1={0} x2={width} y1={current.y} y2={current.y}/>
                        <line className="editor-guide" x1={0} x2={width} y1={current.y + current.height} y2={current.y + current.height}/>
                    </>
                )}
                {boxes.map((box) => (
                    <g key={box.id}>
                        <rect
                            className={box.id === selected ? `${CLASSES[box.kind]} is-selected` : CLASSES[box.kind]}
                            x={box.x}
                            y={box.y}
                            width={box.width}
                            height={box.height}
                            onPointerDown={(event) => start(event, box.id, 'move', box)}
                        />
                        <text className="editor-label" x={box.x + 2} y={box.y - 6} fontSize={label}>{box.label}</text>
                        {box.id === selected ? (
                            <rect className="editor-handle" x={box.x + box.width - handle / 2} y={box.y + box.height - handle / 2} width={handle} height={handle} onPointerDown={(event) => start(event, box.id, 'resize', box)}/>
                        ) : null}
                    </g>
                ))}
                {draft === null ? null : <rect className={drawing === null ? 'editor-box' : CLASSES[drawing]} {...normalized(draft)}/>}
            </svg>
        </div>
    );
}
