import {IconChevronLeft, IconChevronRight} from '@tabler/icons-react';
import {getTranslations} from 'next-intl/server';
import Link from 'next/link';

interface ReadingsPagerPropsInterface {
    meterId: string;
    page: number;
    pages: number;
    size: number;
    sizes: readonly number[];
    total: number;
}

// paging of the readings table: entries per page and the page, both as links that keep the table in view
export default async function ReadingsPager({meterId, page, pages, size, sizes, total}: ReadingsPagerPropsInterface): Promise<React.JSX.Element> {
    const t    = await getTranslations('meter');
    const href = (target: number, entries: number): string => `/meters/${meterId}?page=${target}&size=${entries}#readings`;
    const from = total === 0 ? 0 : (page - 1) * size + 1;
    const to   = Math.min(total, page * size);

    return (
        <nav className="pager" aria-label={t('Pages of the readings')}>
            <span className="pager-sizes">
                <span className="muted">{t('Per page')}</span>
                {sizes.map((entries) => (
                    <Link key={entries} href={href(1, entries)} aria-current={entries === size ? 'true' : undefined}>{entries}</Link>
                ))}
            </span>
            <span className="pager-pages">
                <span className="muted mono">{t('{from}–{to} of {total}', {from, to, total})}</span>
                {page > 1 ? (
                    <Link className="button is-small" href={href(page - 1, size)} aria-label={t('Previous page')}><IconChevronLeft size={16} stroke={1.75} aria-hidden="true"/></Link>
                ) : <span className="button is-small" aria-disabled="true"><IconChevronLeft size={16} stroke={1.75} aria-hidden="true"/></span>}
                <span className="mono">{t('Page {page} of {pages}', {page, pages})}</span>
                {page < pages ? (
                    <Link className="button is-small" href={href(page + 1, size)} aria-label={t('Next page')}><IconChevronRight size={16} stroke={1.75} aria-hidden="true"/></Link>
                ) : <span className="button is-small" aria-disabled="true"><IconChevronRight size={16} stroke={1.75} aria-hidden="true"/></span>}
            </span>
        </nav>
    );
}
