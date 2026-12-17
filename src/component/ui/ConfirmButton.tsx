'use client';

interface ConfirmButtonPropsInterface {
    children: React.ReactNode;
    className?: string;
    label?: string;
    question: string;
}

// a submit button that asks first; the form only goes out after a yes
export default function ConfirmButton({children, className = 'button is-small is-danger', label, question}: ConfirmButtonPropsInterface): React.JSX.Element {
    const confirm = (event: React.MouseEvent<HTMLButtonElement>): void => {
        if (window.confirm(question) === false) {
            event.preventDefault();
        }
    };

    return <button className={className} type="submit" aria-label={label} title={label} onClick={confirm}>{children}</button>;
}
