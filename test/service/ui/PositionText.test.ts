import PositionText from '@/service/ui/PositionText';
import {describe, expect, it} from 'vitest';

describe('PositionText', () => {
    it('cuts to tenths like the digit, so 7.97 is not shown as 8.0', () => {
        expect(PositionText.of(7.97)).toBe('7.9');
        expect(PositionText.of(8)).toBe('8.0');
        expect(PositionText.of(6.3)).toBe('6.3');
        expect(PositionText.of(9.999)).toBe('9.9');
        expect(PositionText.of(null)).toBe('–');
    });
});
