import {getTranslations} from 'next-intl/server';
import Link from 'next/link';

export default async function NotFound(): Promise<React.JSX.Element> {
    const t = await getTranslations('base');

    return (
        <section className="empty" style={{marginTop: '2rem'}}>
            <span className="outline-code" aria-hidden="true">404</span>
            <h1>{t('This page does not exist')}</h1>
            <p className="lead">{t('Maybe the link is outdated or the meter was deleted')}</p>
            <Link className="button is-primary" href="/">{t('To the overview')}</Link>
        </section>
    );
}
