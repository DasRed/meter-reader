import ObjectMerger from '@/service/settings/ObjectMerger';
import {describe, expect, it} from 'vitest';

describe('ObjectMerger', () => {
    it('fills missing keys from the defaults', () => {
        expect(ObjectMerger.merge({mqtt: {enabled: false, port: 1883}, name: 'a'}, {mqtt: {enabled: true}})).toEqual({mqtt: {enabled: true, port: 1883}, name: 'a'});
    });

    it('replaces arrays and ignores values of another type', () => {
        expect(ObjectMerger.merge({list: [1, 2], port: 1883}, {list: [3], port: 'x'})).toEqual({list: [3], port: 1883});
    });

    it('keeps the defaults for a broken source', () => {
        expect(ObjectMerger.merge({a: 1}, null)).toEqual({a: 1});
        expect(ObjectMerger.merge({a: 1}, 'text')).toEqual({a: 1});
    });
});
