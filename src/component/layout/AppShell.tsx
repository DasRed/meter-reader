import Logo from '@/component/brand/Logo';
import AppNav from '@/component/layout/AppNav';
import LanguageSwitcher from '@/component/layout/LanguageSwitcher';
import ThemeToggle from '@/component/layout/ThemeToggle';
import Link from 'next/link';

interface AppShellPropsInterface {
    children: React.ReactNode;
}

// header with navigation, on phones a bottom navigation
export default function AppShell({children}: AppShellPropsInterface): React.JSX.Element {
    return (
        <>
            <header className="app-header">
                <Link href="/" className="brand">
                    <Logo/>
                    <span>Meter Reader</span>
                </Link>
                <AppNav variant="top"/>
                <LanguageSwitcher/>
                <ThemeToggle/>
            </header>
            <main id="main" className="app-main">{children}</main>
            <AppNav variant="bottom"/>
        </>
    );
}
