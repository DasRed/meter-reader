'use client';

import {IconLoader2} from '@tabler/icons-react';
import {useFormStatus} from 'react-dom';

interface SubmitButtonPropsInterface {
    children: React.ReactNode;
    className?: string;
    label?: string;
    /** Sent with the form when this button submits it */
    name?: string;
    value?: string;
}

// shows a spinner while the server action runs
export default function SubmitButton({children, className = 'button is-primary', label, name, value}: SubmitButtonPropsInterface): React.JSX.Element {
    const {pending} = useFormStatus();

    return (
        <button className={className} type="submit" name={name} value={value} disabled={pending} aria-label={label} title={label}>
            {pending ? <IconLoader2 className="spin" size={18} stroke={1.75} aria-hidden="true"/> : null}
            {children}
        </button>
    );
}
