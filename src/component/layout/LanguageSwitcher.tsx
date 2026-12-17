'use client';

import LocaleEnum from '@/enum/LocaleEnum';
import {useLocale, useTranslations} from 'next-intl';
import {useRouter} from 'next/navigation';

const NAMES: Readonly<Record<LocaleEnum, string>> = {
    [LocaleEnum.DE]: 'Deutsch',
    [LocaleEnum.EN]: 'English',
};

// German or English, remembered in a cookie
export default function LanguageSwitcher(): React.JSX.Element {
    const t      = useTranslations('base');
    const locale = useLocale();
    const router = useRouter();

    const change = (event: React.ChangeEvent<HTMLSelectElement>): void => {
        document.cookie = `meter-reader-locale=${event.target.value}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
    };

    return (
        <label className="cluster small">
            <span className="visually-hidden">{t('Language')}</span>
            <select className="select" value={locale} onChange={change} style={{minHeight: '2.5rem', width: 'auto'}}>
                {Object.values(LocaleEnum).map((value) => <option key={value} value={value} lang={value}>{NAMES[value]}</option>)}
            </select>
        </label>
    );
}
