import type MeterInterface from '@/model/meter/MeterInterface';
import {getTranslations} from 'next-intl/server';
import Link from 'next/link';

interface MeterHeaderPropsInterface {
    children?: React.ReactNode;
    current: 'overview' | 'regions' | 'settings';
    meter: MeterInterface;
}

// name of the meter, actions on the right and its three pages as tabs
export default async function MeterHeader({children, current, meter}: MeterHeaderPropsInterface): Promise<React.JSX.Element> {
    const t     = await getTranslations('meter');
    const pages = [
        {href: `/meters/${meter.id}`, key: 'overview', label: t('Overview')},
        {href: `/meters/${meter.id}/regions`, key: 'regions', label: t('Picture and regions')},
        {href: `/meters/${meter.id}/settings`, key: 'settings', label: t('Settings')},
    ];

    return (
        <>
            <div className="page-head">
                <div>
                    <span className="eyebrow">{t('Meter')} / {meter.id}</span>
                    <h1>{meter.name}</h1>
                </div>
                {children}
            </div>
            <nav className="page-tabs" aria-label={t('Pages of the meter')}>
                {pages.map((page) => (
                    <Link key={page.key} href={page.href} aria-current={page.key === current ? 'page' : undefined}>{page.label}</Link>
                ))}
            </nav>
        </>
    );
}
