interface LogoPropsInterface {
    title?: string;
}

// a counter with digit rolls between two corner marks
export default function Logo({title}: LogoPropsInterface): React.JSX.Element {
    return (
        <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role={title === undefined ? undefined : 'img'} aria-hidden={title === undefined ? true : undefined}>
            {title === undefined ? null : <title>{title}</title>}
            <rect width="64" height="64" fill="#393838"/>
            <path d="M4 4H16M4 4V16M60 60H48M60 60V48" stroke="#ec6d01" strokeWidth="3"/>
            <rect x="9" y="23" width="46" height="20" fill="none" stroke="#f5f3f1" strokeOpacity="0.32" strokeWidth="1.5"/>
            <rect x="13" y="27" width="8" height="12" fill="#f5f3f1"/>
            <rect x="23" y="27" width="8" height="12" fill="#f5f3f1"/>
            <rect x="33" y="27" width="8" height="12" fill="#f5f3f1"/>
            <rect x="43" y="27" width="8" height="12" fill="#f79a4d"/>
        </svg>
    );
}
