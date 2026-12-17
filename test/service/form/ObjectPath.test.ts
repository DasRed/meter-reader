import ObjectPath from '@/service/form/ObjectPath';
import {describe, expect, it} from 'vitest';

describe('ObjectPath', () => {
    it('reads nested values', () => {
        expect(ObjectPath.get({image: {adjustment: {contrast: 20}}}, 'image.adjustment.contrast')).toBe(20);
        expect(ObjectPath.get({image: null}, 'image.adjustment')).toBeUndefined();
    });

    it('writes nested values and creates missing objects', () => {
        const target: Record<string, unknown> = {};
        ObjectPath.set(target, 'mqtt.broker.url', 'mqtt://host');

        expect(target).toEqual({mqtt: {broker: {url: 'mqtt://host'}}});
    });
});
