import LocaleEnum from '@/enum/LocaleEnum';

const LOCALES = Object.values(LocaleEnum) as string[];

/** German or English: the saved choice first, then the languages of the browser, then English. */
export default class LocaleNegotiator {
    static readonly COOKIE = 'meter-reader-locale';

    static fromAcceptLanguage(header: string | null): LocaleEnum | null {
        if (header === null || header.trim() === '') {
            return null;
        }

        const ranges = header
            .split(',')
            .map((part, index) => {
                const [tag, ...parameters] = part.trim().split(';');
                const quality              = parameters.map((parameter) => /^\s*q=([\d.]+)\s*$/.exec(parameter)).find((match) => match !== null);

                return {index, language: tag.trim().toLowerCase().split(/[-_]/)[0], quality: quality === undefined ? 1 : Number(quality[1])};
            })
            .filter((range) => range.quality > 0 && LOCALES.includes(range.language))
            .toSorted((first, second) => second.quality - first.quality || first.index - second.index);

        return ranges.length === 0 ? null : ranges[0].language as LocaleEnum;
    }

    static negotiate(saved: string | undefined, acceptLanguage: string | null): LocaleEnum {
        if (saved !== undefined && LOCALES.includes(saved)) {
            return saved as LocaleEnum;
        }

        return LocaleNegotiator.fromAcceptLanguage(acceptLanguage) ?? LocaleEnum.EN;
    }
}
