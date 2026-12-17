'use client';

import LocaleEnum from '@/enum/LocaleEnum';
import {useLocale, useTranslations} from 'next-intl';
import {useRouter} from 'next/navigation';

const NAMES: Readonly<Record<LocaleEnum, string>> = {
    [LocaleEnum.DE]: 'Deutsch',
    [LocaleEnum.EN]: 'English',
};

// the languages side by side as on marco-starker.de, the choice is remembered in a cookie
export default function LanguageSwitcher(): React.JSX.Element {
    const t      = useTranslations('base');
    const locale = useLocale();
    const router = useRouter();

    const change = (value: LocaleEnum): void => {
        document.cookie = `meter-reader-locale=${value}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
    };

    return (
        <div className="language-switch" role="group" aria-label={t('Language')}>
            {Object.values(LocaleEnum).map((value) => (
                <button key={value} type="button" lang={value} title={NAMES[value]} aria-pressed={value === locale} onClick={() => change(value)}>{value}</button>
            ))}
        </div>
    );
}
