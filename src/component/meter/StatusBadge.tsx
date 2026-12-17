import ReadingStatusEnum from '@/enum/ReadingStatusEnum';
import {getTranslations} from 'next-intl/server';

interface StatusBadgePropsInterface {
    status: ReadingStatusEnum | null;
}

const DOTS: Readonly<Record<ReadingStatusEnum, string>> = {
    [ReadingStatusEnum.ERROR]:    'status-dot is-error',
    [ReadingStatusEnum.MANUAL]:   'status-dot',
    [ReadingStatusEnum.OK]:       'status-dot is-ok',
    [ReadingStatusEnum.REJECTED]: 'status-dot is-warning',
};

// colored dot and word for the status of a reading
export default async function StatusBadge({status}: StatusBadgePropsInterface): Promise<React.JSX.Element> {
    const t = await getTranslations('status');
    if (status === null) {
        return <span className="cluster small muted"><span className="status-dot" aria-hidden="true"/>{t('Not read yet')}</span>;
    }

    const labels: Readonly<Record<ReadingStatusEnum, string>> = {
        [ReadingStatusEnum.ERROR]:    t('Error'),
        [ReadingStatusEnum.MANUAL]:   t('Set by hand'),
        [ReadingStatusEnum.OK]:       t('Accepted'),
        [ReadingStatusEnum.REJECTED]: t('Rejected'),
    };

    return <span className="cluster small" style={{gap: '0.4rem'}}><span className={DOTS[status]} aria-hidden="true"/>{labels[status]}</span>;
}
