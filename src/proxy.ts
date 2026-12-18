import getConfig from '@/config/getConfig';
import BasicAuth from '@/service/auth/BasicAuth';
import SetupState from '@/service/settings/SetupState';
import {type NextRequest, NextResponse} from 'next/server';

const SETUP = '/setup';

// optional login: with METER_READER_AUTH_PASSWORD every page and API (except the health check) asks for it;
// without settings every page leads to the setup wizard
export function proxy(request: NextRequest): NextResponse {
    const {auth, configPath} = getConfig();
    if (auth.password !== '' && BasicAuth.verify(request.headers.get('authorization'), auth.username, auth.password) === false) {
        return new NextResponse('Authentication required', {
            headers: {'WWW-Authenticate': 'Basic realm="Meter Reader", charset="UTF-8"'},
            status:  401,
        });
    }

    // the wizard stays reachable afterwards, it can be run again from the page System
    if (SetupState.done(configPath) === false && request.nextUrl.pathname !== SETUP) {
        return NextResponse.redirect(new URL(SETUP, request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/((?!api/health|_next/static|_next/image|icon.svg|favicon.ico).*)'],
};
