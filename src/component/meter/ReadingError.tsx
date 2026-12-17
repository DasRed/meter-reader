import {getTranslations} from 'next-intl/server';

interface ReadingErrorPropsInterface {
    error: string | null;
    values: Record<string, string>;
}

// the stable error key of a reading in words, with its values
export default async function ReadingError({error, values}: ReadingErrorPropsInterface): Promise<React.JSX.Element | null> {
    const t = await getTranslations('reading');
    if (error === null) {
        return null;
    }

    return <span>{t.has(error) ? t(error, values) : `${error} ${JSON.stringify(values)}`}</span>;
}
