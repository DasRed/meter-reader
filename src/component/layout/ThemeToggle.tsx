'use client';

import ThemeScript from '@/service/ui/ThemeScript';
import {IconDeviceDesktop, IconMoon, IconSun} from '@tabler/icons-react';
import {useTranslations} from 'next-intl';
import {useEffect} from 'react';

function apply(choice: string): void {
    const dark = choice === 'dark' || (choice === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme-choice', choice);
}

// system first, then the opposite of what the system shows, then the other one and back to system
function order(): string[] {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? ['system', 'light', 'dark'] : ['system', 'dark', 'light'];
}

function toggle(): void {
    const current = document.documentElement.getAttribute('data-theme-choice') ?? 'system';
    const steps   = order();
    const next    = steps[(steps.indexOf(current) + 1) % steps.length];
    if (next === 'system') {
        localStorage.removeItem(ThemeScript.STORAGE_KEY);
    }
    else {
        localStorage.setItem(ThemeScript.STORAGE_KEY, next);
    }
    apply(next);
}

// three states, the icon of the current one is chosen by CSS from data-theme-choice
export default function ThemeToggle(): React.JSX.Element {
    const t = useTranslations('base');

    useEffect(() => {
        const media    = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = (): void => {
            if (document.documentElement.getAttribute('data-theme-choice') === 'system') {
                apply('system');
            }
        };
        media.addEventListener('change', onChange);

        return () => media.removeEventListener('change', onChange);
    }, []);

    return (
        <button type="button" className="icon-button theme-toggle" onClick={toggle} title={t('Switch theme: system, light, dark')} aria-label={t('Switch theme: system, light, dark')}>
            <IconDeviceDesktop className="icon-system" size={19} stroke={1.75}/>
            <IconSun className="icon-light" size={19} stroke={1.75}/>
            <IconMoon className="icon-dark" size={19} stroke={1.75}/>
        </button>
    );
}
