import ModelTypeEnum from '@/enum/ModelTypeEnum';
import ModelFileName from '@/service/model/ModelFileName';
import {describe, expect, it} from 'vitest';

describe('ModelFileName', () => {
    it.each([
        ['dig-cont_0900_s3_q.tflite', {quantized: true, type: ModelTypeEnum.DIG_CONT, version: 900}],
        ['dig-class100-0182-s2_q.tflite', {quantized: true, type: ModelTypeEnum.DIG_CLASS100, version: 182}],
        ['dig-class100-0180-s2-q.tflite', {quantized: true, type: ModelTypeEnum.DIG_CLASS100, version: 180}],
        ['dig-class11_1701_s2.tflite', {quantized: false, type: ModelTypeEnum.DIG_CLASS11, version: 1701}],
        ['ana-cont_1500_s2_q.tflite', {quantized: true, type: ModelTypeEnum.ANA_CONT, version: 1500}],
    ])('reads %s', (file, expected) => {
        expect(ModelFileName.parse(file)).toEqual(expected);
    });

    it('knows the type of other names that start with it', () => {
        expect(ModelFileName.parse('dig-class100-custom.tflite')).toBeNull();
        expect(ModelFileName.typeOf('dig-class100-custom.tflite')).toBe(ModelTypeEnum.DIG_CLASS100);
        expect(ModelFileName.typeOf('dig-class11-custom.tflite')).toBe(ModelTypeEnum.DIG_CLASS11);
        expect(ModelFileName.typeOf('model.tflite')).toBeNull();
    });

    it('accepts only plain file names', () => {
        expect(ModelFileName.isSafe('dig-cont_0900_s3_q.tflite')).toBe(true);
        expect(ModelFileName.isSafe('../settings.tflite')).toBe(false);
        expect(ModelFileName.isSafe('models/dig.tflite')).toBe(false);
        expect(ModelFileName.isSafe('dig.json')).toBe(false);
    });
});
