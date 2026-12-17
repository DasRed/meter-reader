'use client';

import {IconBrain, IconGauge, IconServer, IconWifi} from '@tabler/icons-react';
import {useTranslations} from 'next-intl';
import Link from 'next/link';
import {usePathname} from 'next/navigation';

const ITEMS = [
    {href: '/', icon: IconGauge, label: 'Meters'},
    {href: '/models', icon: IconBrain, label: 'Models'},
    {href: '/mqtt', icon: IconWifi, label: 'Home Assistant'},
    {href: '/system', icon: IconServer, label: 'System'},
] as const;

function isCurrent(pathname: string, href: string): boolean {
    if (href === '/') {
        return pathname === '/' || pathname.startsWith('/meters');
    }

    return pathname === href || pathname.startsWith(`${href}/`);
}

// main navigation; on phones it moves to the bottom
export default function AppNav({variant}: {variant: 'bottom' | 'top'}): React.JSX.Element {
    const t        = useTranslations('navigation');
    const pathname = usePathname();
    if (pathname === '/setup') {
        return <></>;
    }

    return (
        <nav className={variant === 'bottom' ? 'bottom-nav is-four' : 'app-nav'} aria-label={t('Main navigation')}>
            {ITEMS.map(({href, icon: Icon, label}) => (
                <Link key={href} href={href} aria-current={isCurrent(pathname, href) ? 'page' : undefined}>
                    <Icon size={19} stroke={1.75} aria-hidden="true"/>
                    <span>{t(label)}</span>
                </Link>
            ))}
        </nav>
    );
}
