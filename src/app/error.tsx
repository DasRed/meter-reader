'use client';

import {useTranslations} from 'next-intl';

interface ErrorPagePropsInterface {
    error: Error & {digest?: string};
    reset: () => void;
}

export default function ErrorPage({error, reset}: ErrorPagePropsInterface): React.JSX.Element {
    const t = useTranslations('base');

    return (
        <section className="tile" style={{minHeight: '16rem', justifyContent: 'center', alignItems: 'flex-start'}}>
            <span className="tile-label">{t('Error')}</span>
            <h1>{t('Something went wrong')}</h1>
            <p className="lead">{error.message}</p>
            <button type="button" className="button is-primary" onClick={reset}>{t('Try again')}</button>
        </section>
    );
}
