import Logo from '@/component/brand/Logo';
import AppNav from '@/component/layout/AppNav';
import LanguageSwitcher from '@/component/layout/LanguageSwitcher';
import ThemeToggle from '@/component/layout/ThemeToggle';
import getRuntime from '@/lib/getRuntime';
import type NavMeterInterface from '@/model/ui/NavMeterInterface';
import ValueFormat from '@/service/ui/ValueFormat';
import {getLocale} from 'next-intl/server';
import Link from 'next/link';

interface AppShellPropsInterface {
    children: React.ReactNode;
}

// sidebar with brand, navigation, meters and the language and theme switch; on phones a top bar and a bottom navigation
export default async function AppShell({children}: AppShellPropsInterface): Promise<React.JSX.Element> {
    const runtime                    = getRuntime();
    const locale                     = await getLocale();
    const settings                   = await runtime.settings.get();
    const meters: NavMeterInterface[] = settings.meters.map((meter) => ({
        id:    meter.id,
        name:  meter.name,
        value: `${ValueFormat.format(runtime.history.getState(meter.id)?.value ?? null, meter.homeAssistant.precision, locale)} ${meter.homeAssistant.unit}`,
    }));

    return (
        <>
            <div className="app">
                <header className="app-header">
                    <Link href="/" className="brand">
                        <Logo/>
                        <span>Meter <span>Reader</span></span>
                    </Link>
                    <AppNav meters={meters} variant="side"/>
                    <div className="app-tools">
                        <LanguageSwitcher/>
                        <ThemeToggle/>
                    </div>
                </header>
                <main id="main" className="app-main">{children}</main>
            </div>
            <AppNav meters={meters} variant="bottom"/>
        </>
    );
}
