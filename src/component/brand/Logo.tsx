interface LogoPropsInterface {
    title?: string;
}

// a counter in Solarized colours: digit rolls, the last one orange, and the accent colours below
export default function Logo({title}: LogoPropsInterface): React.JSX.Element {
    return (
        <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role={title === undefined ? undefined : 'img'} aria-hidden={title === undefined ? true : undefined}>
            {title === undefined ? null : <title>{title}</title>}
            <rect width="64" height="64" rx="12" fill="#002b36"/>
            <rect x="8" y="22" width="48" height="20" rx="3" fill="#073642" stroke="#586e75" strokeWidth="1.5"/>
            <rect x="12" y="26" width="8" height="12" rx="1" fill="#eee8d5"/>
            <rect x="22" y="26" width="8" height="12" rx="1" fill="#eee8d5"/>
            <rect x="32" y="26" width="8" height="12" rx="1" fill="#eee8d5"/>
            <rect x="44" y="26" width="8" height="12" rx="1" fill="#cb4b16"/>
            <rect x="8" y="48" width="20" height="3" rx="1.5" fill="#b58900"/>
            <rect x="31" y="48" width="9" height="3" rx="1.5" fill="#2aa198"/>
            <rect x="43" y="48" width="13" height="3" rx="1.5" fill="#268bd2"/>
        </svg>
    );
}
