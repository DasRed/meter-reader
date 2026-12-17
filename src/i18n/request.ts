import LocaleNegotiator from '@/service/i18n/LocaleNegotiator';
import translation from '@/translation/index';
import {getRequestConfig} from 'next-intl/server';
import {cookies, headers} from 'next/headers';

// no language in the URL: the chosen one (cookie) or the one of the browser
export default getRequestConfig(async () => {
    const locale = LocaleNegotiator.negotiate((await cookies()).get(LocaleNegotiator.COOKIE)?.value, (await headers()).get('accept-language'));

    return {
        locale,
        messages: translation[locale],
        timeZone: 'Europe/Berlin',
    };
});
