import '@/app/globals.css';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/space-grotesk';
import AppShell from '@/component/layout/AppShell';
import ThemeScript from '@/service/ui/ThemeScript';
import type {Metadata, Viewport} from 'next';
import {NextIntlClientProvider} from 'next-intl';
import {getLocale, getTranslations} from 'next-intl/server';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('base');

    return {
        applicationName: 'Meter Reader',
        description:     t('Reads water, gas and power meters from camera pictures and sends the values to Home Assistant'),
        robots:          {follow: false, index: false},
        title:           {default: 'Meter Reader', template: '%s · Meter Reader'},
    };
}

export const viewport: Viewport = {
    themeColor: [
        {color: '#f2f1ef', media: '(prefers-color-scheme: light)'},
        {color: '#393838', media: '(prefers-color-scheme: dark)'},
    ],
};

export default async function RootLayout({children}: Readonly<{children: React.ReactNode}>): Promise<React.JSX.Element> {
    const locale = await getLocale();
    const t      = await getTranslations('base');

    return (
        <html lang={locale} data-theme="light" data-theme-choice="system" suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{__html: ThemeScript.source()}}/>
            </head>
            <body>
                <a className="skip-link" href="#main">{t('Skip to content')}</a>
                <NextIntlClientProvider>
                    <AppShell>{children}</AppShell>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
