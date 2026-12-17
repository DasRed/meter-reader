'use client';

import testMQTTConnection from '@/action/testMQTTConnection';
import {IconLoader2, IconPlugConnected} from '@tabler/icons-react';
import {useTranslations} from 'next-intl';
import {useRef, useState, useTransition} from 'react';

// tries the broker entered in the surrounding form, without saving it
export default function MQTTTestButton(): React.JSX.Element {
    const t                   = useTranslations('setup');
    const button              = useRef<HTMLButtonElement>(null);
    const [pending, start]    = useTransition();
    const [result, setResult] = useState<{error: string | null} | null>(null);

    const test = (): void => {
        const form = button.current?.form;
        if (form === null || form === undefined) {
            return;
        }

        const data = new FormData(form);
        setResult(null);
        start(async () => {
            setResult({error: await testMQTTConnection(data)});
        });
    };

    let message: React.JSX.Element | null = null;
    if (result !== null) {
        message = result.error === null
                  ? <div className="notice is-success" role="status">{t('The broker accepted the connection')}</div>
                  : <div className="notice is-error" role="alert">{t('No connection: {error}', {error: result.error})}</div>;
    }

    return (
        <div className="stack mb-3" style={{gap: '0.6rem'}}>
            <div className="cluster">
                <button ref={button} className="button" type="button" onClick={test} disabled={pending}>
                    {pending ? <IconLoader2 className="spin" size={18} stroke={1.75} aria-hidden="true"/> : <IconPlugConnected size={18} stroke={1.75} aria-hidden="true"/>}
                    {t('Test connection')}
                </button>
                <span className="small muted">{t('Connects once and sends nothing')}</span>
            </div>
            {message}
        </div>
    );
}
