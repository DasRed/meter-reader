import {createHash, timingSafeEqual} from 'node:crypto';

/** HTTP basic auth against one user from the environment. */
export default class BasicAuth {
    /** Compares hashes of the same length, so the time tells neither content nor length. */
    protected static equal(first: string, second: string): boolean {
        return timingSafeEqual(createHash('sha256').update(first).digest(), createHash('sha256').update(second).digest());
    }

    static verify(header: string | null, username: string, password: string): boolean {
        if (header === null || header.startsWith('Basic ') === false) {
            return false;
        }

        const decoded   = Buffer.from(header.slice(6).trim(), 'base64').toString('utf8');
        const separator = decoded.indexOf(':');
        if (separator === -1) {
            return false;
        }

        const userOk     = BasicAuth.equal(decoded.slice(0, separator), username);
        const passwordOk = BasicAuth.equal(decoded.slice(separator + 1), password);

        return userOk && passwordOk;
    }
}
