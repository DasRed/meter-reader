interface SectionPropsInterface {
    children: React.ReactNode;
    description?: string;
    id?: string;
    index: number;
    title: string;
    wide?: boolean;
}

// a numbered section of a page: the head on the left on wide pages, the content on the right; wide ones stack
export default function Section({children, description, id, index, title, wide = false}: SectionPropsInterface): React.JSX.Element {
    return (
        <section id={id} className={wide ? 'section is-wide' : 'section'}>
            <header className="section-head">
                <span className="index">[{String(index).padStart(2, '0')}]</span>
                <h2>{title}</h2>
                {description === undefined ? null : <p>{description}</p>}
            </header>
            <div className="section-body">{children}</div>
        </section>
    );
}
