import RegionClassifier from '@/service/reading/RegionClassifier';
import {describe, expect, it} from 'vitest';

function oneHot(length: number, index: number, value: number = 1): Float32Array {
    const output  = new Float32Array(length);
    output[index] = value;

    return output;
}

describe('RegionClassifier', () => {
    it('reads a pointer from sine and cosine', () => {
        expect(RegionClassifier.classify(Float32Array.of(0, 1), false, 0).value).toBeCloseTo(0);
        expect(RegionClassifier.classify(Float32Array.of(1, 0), false, 0).value).toBeCloseTo(2.5);
        expect(RegionClassifier.classify(Float32Array.of(1, 0), true, 0).value).toBeCloseTo(7.5);
    });

    it('reads whole digits and N from eleven classes', () => {
        expect(RegionClassifier.classify(oneHot(11, 7), false, 0)).toEqual({confidence: 1, integer: true, value: 7});
        expect(RegionClassifier.classify(oneHot(11, 10), false, 0).value).toBeNull();
    });

    it('reads tenths of a digit from a hundred classes', () => {
        const result = RegionClassifier.classify(oneHot(100, 63), false, 0);

        expect(result.value).toBeCloseTo(6.3);
        expect(result.confidence).toBeCloseTo(1);
    });

    it('turns logits into probabilities before it judges the confidence', () => {
        const result = RegionClassifier.classify(oneHot(100, 71, 12), false, 0);

        expect(result.value).toBeCloseTo(7.1);
        expect(result.confidence).toBeGreaterThan(0.99);
    });

    it('marks an unsure continuous digit as unreadable', () => {
        const output = new Float32Array(10).fill(0.1);

        expect(RegionClassifier.classify(output, false, 0.5).value).toBeNull();
    });
});
