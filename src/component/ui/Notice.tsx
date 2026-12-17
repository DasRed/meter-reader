import {IconAlertCircle, IconCircleCheck} from '@tabler/icons-react';
import {getTranslations} from 'next-intl/server';

interface NoticePropsInterface {
    /** Error message, shown as is */
    error?: string;
    /** Translation key of the namespace saved */
    saved?: string;
}

// the result of the last server action, passed in the query string
export default async function Notice({error, saved}: NoticePropsInterface): Promise<React.JSX.Element | null> {
    const t = await getTranslations('saved');
    if (error !== undefined && error !== '') {
        return (
            <div className="notice is-error" role="alert">
                <IconAlertCircle size={20} stroke={1.75} aria-hidden="true"/>
                <span>{error}</span>
            </div>
        );
    }
    if (saved === undefined || saved === '') {
        return null;
    }

    return (
        <div className="notice is-success" role="status">
            <IconCircleCheck size={20} stroke={1.75} aria-hidden="true"/>
            <span>{t.has(saved) ? t(saved) : t('done')}</span>
        </div>
    );
}
