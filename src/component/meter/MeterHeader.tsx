import type MeterInterface from '@/model/meter/MeterInterface';
import {getTranslations} from 'next-intl/server';
import Link from 'next/link';

interface MeterHeaderPropsInterface {
    current: 'overview' | 'regions' | 'settings';
    meter: MeterInterface;
}

// name of the meter and its three pages
export default async function MeterHeader({current, meter}: MeterHeaderPropsInterface): Promise<React.JSX.Element> {
    const t     = await getTranslations('meter');
    const pages = [
        {href: `/meters/${meter.id}`, key: 'overview', label: t('Overview')},
        {href: `/meters/${meter.id}/regions`, key: 'regions', label: t('Picture and regions')},
        {href: `/meters/${meter.id}/settings`, key: 'settings', label: t('Settings')},
    ];

    return (
        <div className="page-head">
            <div>
                <span className="tile-label">{t('Meter')} · {meter.id}</span>
                <h1>{meter.name}</h1>
            </div>
            <nav className="section-nav" aria-label={t('Pages of the meter')}>
                {pages.map((page) => (
                    <Link key={page.key} className={page.key === current ? 'chip is-active' : 'chip'} href={page.href} aria-current={page.key === current ? 'page' : undefined}>{page.label}</Link>
                ))}
            </nav>
        </div>
    );
}
