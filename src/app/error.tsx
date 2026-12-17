'use client';

import {useTranslations} from 'next-intl';

interface ErrorPagePropsInterface {
    error: Error & {digest?: string};
    reset: () => void;
}

export default function ErrorPage({error, reset}: ErrorPagePropsInterface): React.JSX.Element {
    const t = useTranslations('base');

    return (
        <section className="empty" style={{marginTop: '2rem'}}>
            <span className="outline-code" aria-hidden="true">500</span>
            <span className="eyebrow">{t('Error')}</span>
            <h1>{t('Something went wrong')}</h1>
            <p className="lead">{error.message}</p>
            <button type="button" className="button is-primary" onClick={reset}>{t('Try again')}</button>
        </section>
    );
}
