import type LocaleEnum from '@/enum/LocaleEnum';
import de from '@/translation/de/index';
import en from '@/translation/en/index';
import type TranslationType from '@/translation/TranslationType';

// a missing key fails the typecheck, extra keys fail the test
const translation: Readonly<Record<LocaleEnum, TranslationType>> = {de, en};

export default translation;
