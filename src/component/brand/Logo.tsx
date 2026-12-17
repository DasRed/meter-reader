interface LogoPropsInterface {
    title?: string;
}

// a counter with digit rolls and a drop
export default function Logo({title}: LogoPropsInterface): React.JSX.Element {
    return (
        <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role={title === undefined ? undefined : 'img'} aria-hidden={title === undefined ? true : undefined}>
            {title === undefined ? null : <title>{title}</title>}
            <rect width="64" height="64" rx="4" fill="#0b2c6b"/>
            <path d="M0 16H64M0 32H64M0 48H64M16 0V64M32 0V64M48 0V64" stroke="#a9c3f2" strokeOpacity="0.18"/>
            <rect x="8" y="22" width="48" height="22" rx="1.5" fill="none" stroke="#e8f0ff" strokeWidth="2"/>
            <rect x="12" y="26" width="8" height="14" rx="1" fill="#e8f0ff"/>
            <rect x="22" y="26" width="8" height="14" rx="1" fill="#e8f0ff"/>
            <rect x="32" y="26" width="8" height="14" rx="1" fill="#e8f0ff"/>
            <rect x="44" y="26" width="8" height="14" rx="1" fill="#f5b700"/>
            <path d="M32 6C32 6 26 13 26 16.5A6 6 0 0 0 38 16.5C38 13 32 6 32 6Z" fill="#f5b700"/>
            <path d="M8 52H56M8 49V55M56 49V55" stroke="#a9c3f2" strokeWidth="1.5"/>
        </svg>
    );
}
