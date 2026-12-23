import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';
import RegionKindEnum from '@/enum/RegionKindEnum';
import LayoutValidator from '@/service/regions/LayoutValidator';
import {describe, expect, it} from 'vitest';

const LAYOUT: MeterLayoutInterface = {
    adjustment:       {autoContrast: false, brightness: 0, contrast: 0, gamma: 1, grayscale: false, invert: false, saturation: 0, sharpness: 0},
    alignmentEnabled: true,
    capture:          [],
    meterId:          'water',
    mirrorHorizontal: false,
    mirrorVertical:   false,
    normalizeRegions: true,
    references:       [{area: {height: 30, width: 30, x: 10, y: 10}, id: 'r1'}],
    regions:          [{counterClockwise: false, height: 100, id: 'a', kind: RegionKindEnum.DIGIT, name: 'dig1', register: 'value', width: 50, x: 100, y: 100}],
    registers:        [{id: 'value', label: 'Register 1'}],
    rotation:         193.5,
    searchRange:      20,
};

describe('LayoutValidator', () => {
    it('accepts a layout inside the picture', () => {
        expect(LayoutValidator.validate(LAYOUT, 640, 480)).toBeNull();
    });

    it('finds what cannot be read', () => {
        expect(LayoutValidator.validate({...LAYOUT, rotation: 360}, 640, 480)).toBe('The rotation has to be between 0 and 360 degrees');
        expect(LayoutValidator.validate({...LAYOUT, regions: [{...LAYOUT.regions[0], x: 700}]}, 640, 480)).toBe('A region lies outside the picture');
        expect(LayoutValidator.validate({...LAYOUT, regions: [{...LAYOUT.regions[0], width: 2}]}, 640, 480)).toBe('A region is too small');
        expect(LayoutValidator.validate({...LAYOUT, regions: [{...LAYOUT.regions[0], register: 'gone'}]}, 640, 480)).toBe('A region belongs to no register');
        expect(LayoutValidator.validate({...LAYOUT, references: [{area: {height: 30, width: 30, x: 620, y: 10}, id: 'r1'}]}, 640, 480)).toBe('A reference lies outside the picture');
        expect(LayoutValidator.validate({...LAYOUT, regions: [{...LAYOUT.regions[0], x: 600}]}, 640, 480)).toBeNull();
    });
});
