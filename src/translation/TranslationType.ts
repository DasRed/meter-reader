import type en from '@/translation/en/index';

// German has every key of English, the values are free text
type TranslationType = {readonly [Namespace in keyof typeof en]: {readonly [Key in keyof typeof en[Namespace]]: string}};

export default TranslationType;
