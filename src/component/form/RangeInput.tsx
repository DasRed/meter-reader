'use client';

import {useState} from 'react';

interface RangeInputPropsInterface {
    id: string;
    max: number;
    min: number;
    name: string;
    step: number;
    value: number;
}

// slider with the current number next to it
export default function RangeInput({id, max, min, name, step, value}: RangeInputPropsInterface): React.JSX.Element {
    const [current, setCurrent] = useState(value);

    return (
        <span className="range-field">
            <input id={id} type="range" name={name} min={min} max={max} step={step} value={current} onChange={(event) => setCurrent(Number(event.target.value))}/>
            <output htmlFor={id}>{current}</output>
        </span>
    );
}
