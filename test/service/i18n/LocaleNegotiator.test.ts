import LocaleEnum from '@/enum/LocaleEnum';
import LocaleNegotiator from '@/service/i18n/LocaleNegotiator';
import {describe, expect, it} from 'vitest';

describe('LocaleNegotiator', () => {
    it('prefers the saved choice', () => {
        expect(LocaleNegotiator.negotiate('de', 'en-US,en;q=0.9')).toBe(LocaleEnum.DE);
    });

    it('follows the browser by quality', () => {
        expect(LocaleNegotiator.negotiate(undefined, 'fr-FR,de;q=0.8,en;q=0.5')).toBe(LocaleEnum.DE);
        expect(LocaleNegotiator.negotiate('xx', 'en;q=0.4,de-AT;q=0.9')).toBe(LocaleEnum.DE);
    });

    it('falls back to English', () => {
        expect(LocaleNegotiator.negotiate(undefined, 'fr-FR')).toBe(LocaleEnum.EN);
        expect(LocaleNegotiator.negotiate(undefined, null)).toBe(LocaleEnum.EN);
    });
});
