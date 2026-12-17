import type MeterInterface from '@/model/meter/MeterInterface';
import {IconGauge, IconPhoto, IconSettings} from '@tabler/icons-react';
import {getTranslations} from 'next-intl/server';
import Link from 'next/link';

interface MeterHeaderPropsInterface {
    children?: React.ReactNode;
    current: 'overview' | 'regions' | 'settings';
    meter: MeterInterface;
    sections?: {id: string; label: string}[];
}

// name of the meter, actions on the right and its three pages as tabs that stay on top while scrolling
export default async function MeterHeader({children, current, meter, sections = []}: MeterHeaderPropsInterface): Promise<React.JSX.Element> {
    const t     = await getTranslations('meter');
    const pages = [
        {href: `/meters/${meter.id}`, icon: IconGauge, key: 'overview', label: t('Overview')},
        {href: `/meters/${meter.id}/regions`, icon: IconPhoto, key: 'regions', label: t('Picture and regions')},
        {href: `/meters/${meter.id}/settings`, icon: IconSettings, key: 'settings', label: t('Settings')},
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
            <div className="tabs-bar">
                <nav className="tabs" aria-label={t('Pages of the meter')}>
                    {pages.map(({href, icon: Icon, key, label}) => (
                        <Link key={key} href={href} aria-current={key === current ? 'page' : undefined}>
                            <Icon size={18} stroke={1.75} aria-hidden="true"/>{label}
                        </Link>
                    ))}
                </nav>
                {sections.length === 0 ? null : (
                    <nav className="tabs is-sections" aria-label={t('Sections')}>
                        {sections.map((section, index) => (
                            <a key={section.id} href={`#${section.id}`}><span className="tab-index">{String(index + 1).padStart(2, '0')}</span>{section.label}</a>
                        ))}
                    </nav>
                )}
            </div>
        </>
    );
}
