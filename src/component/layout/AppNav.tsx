'use client';

import type NavMeterInterface from '@/model/ui/NavMeterInterface';
import {IconBrain, IconGauge, IconServer, IconWifi} from '@tabler/icons-react';
import {useTranslations} from 'next-intl';
import Link from 'next/link';
import {usePathname} from 'next/navigation';

interface AppNavPropsInterface {
    meters: NavMeterInterface[];
    variant: 'bottom' | 'side';
}

const ITEMS = [
    {href: '/', icon: IconGauge, label: 'Meters'},
    {href: '/models', icon: IconBrain, label: 'Models'},
    {href: '/mqtt', icon: IconWifi, label: 'Home Assistant'},
    {href: '/system', icon: IconServer, label: 'System'},
] as const;

function isCurrent(pathname: string, href: string): boolean {
    if (href === '/') {
        return pathname === '/';
    }

    return pathname === href || pathname.startsWith(`${href}/`);
}

// main navigation: in the sidebar with the meters below "Meters", on phones at the bottom
export default function AppNav({meters, variant}: AppNavPropsInterface): React.JSX.Element {
    const t        = useTranslations('navigation');
    const pathname = usePathname();
    if (pathname === '/setup') {
        return <></>;
    }

    if (variant === 'bottom') {
        return (
            <nav className="bottom-nav" aria-label={t('Main navigation')}>
                {ITEMS.map(({href, icon: Icon, label}) => (
                    <Link key={href} href={href} aria-current={isCurrent(pathname, href) || (href === '/' && pathname.startsWith('/meters')) ? 'page' : undefined}>
                        <Icon size={19} stroke={1.75} aria-hidden="true"/>
                        <span>{t(label)}</span>
                    </Link>
                ))}
            </nav>
        );
    }

    return (
        <nav className="app-nav" aria-label={t('Main navigation')}>
            {ITEMS.map(({href, label}) => (
                <div key={href}>
                    <Link href={href} aria-current={isCurrent(pathname, href) ? 'page' : undefined}>{t(label)}</Link>
                    {href === '/' ? (
                        <div className="nav-meters">
                            {meters.map((meter) => (
                                <Link key={meter.id} href={`/meters/${meter.id}`} aria-current={pathname.startsWith(`/meters/${meter.id}`) ? 'page' : undefined}>
                                    <span>{meter.name}</span>
                                    <span className="nav-value">{meter.value}</span>
                                </Link>
                            ))}
                            <Link href="/meters/new" aria-current={pathname === '/meters/new' ? 'page' : undefined}>{t('New meter')}</Link>
                        </div>
                    ) : null}
                </div>
            ))}
        </nav>
    );
}
