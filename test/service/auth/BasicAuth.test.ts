import BasicAuth from '@/service/auth/BasicAuth';
import {describe, expect, it} from 'vitest';

function header(credentials: string): string {
    return `Basic ${Buffer.from(credentials).toString('base64')}`;
}

describe('BasicAuth', () => {
    it('accepts the right user and password', () => {
        expect(BasicAuth.verify(header('admin:pa:ss'), 'admin', 'pa:ss')).toBe(true);
    });

    it('refuses wrong or missing credentials', () => {
        expect(BasicAuth.verify(header('admin:wrong'), 'admin', 'pa:ss')).toBe(false);
        expect(BasicAuth.verify(header('other:pa:ss'), 'admin', 'pa:ss')).toBe(false);
        expect(BasicAuth.verify(header('admin'), 'admin', 'pa:ss')).toBe(false);
        expect(BasicAuth.verify('Bearer x', 'admin', 'pa:ss')).toBe(false);
        expect(BasicAuth.verify(null, 'admin', 'pa:ss')).toBe(false);
    });
});
