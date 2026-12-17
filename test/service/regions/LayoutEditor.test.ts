import EditorBoxKindEnum from '@/enum/EditorBoxKindEnum';
import RegionKindEnum from '@/enum/RegionKindEnum';
import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';
import LayoutEditor from '@/service/regions/LayoutEditor';
import {describe, expect, it} from 'vitest';

const EMPTY: MeterLayoutInterface = {
    adjustment:       {autoContrast: false, brightness: 0, contrast: 0, gamma: 1, grayscale: false, invert: false, saturation: 0, sharpness: 0},
    alignmentEnabled: false,
    capture:          [],
    fineRotation:     0,
    meterId:          'water',
    mirrorHorizontal: false,
    mirrorVertical:   false,
    normalizeRegions: true,
    references:       [],
    regions:          [],
    rotation:         0,
};
const AREA = {height: 100, width: 56, x: 480, y: 381};

describe('LayoutEditor', () => {
    it('adds regions with free names and references to capture', () => {
        let layout = LayoutEditor.add(EMPTY, EditorBoxKindEnum.DIGIT, AREA, 'a');
        layout     = LayoutEditor.add(layout, EditorBoxKindEnum.ANALOG, AREA, 'b');
        layout     = LayoutEditor.add(layout, EditorBoxKindEnum.REFERENCE, AREA, 'c');

        expect(layout.regions.map((region) => [region.name, region.kind])).toEqual([['dig1', RegionKindEnum.DIGIT], ['ana1', RegionKindEnum.ANALOG]]);
        expect(layout.references.map((reference) => reference.id)).toEqual(['c']);
        expect(layout.capture).toEqual(['c']);
    });

    it('copies a region to the right with the distance to the one before', () => {
        let layout = LayoutEditor.add(EMPTY, EditorBoxKindEnum.DIGIT, AREA, 'a');
        layout     = LayoutEditor.duplicate(layout, 'a', 'b');
        layout     = LayoutEditor.update(layout, 'b', {...AREA, x: 580});
        layout     = LayoutEditor.duplicate(layout, 'b', 'c');

        expect(layout.regions.map((region) => [region.name, region.x])).toEqual([['dig1', 480], ['dig2', 580], ['dig3', 680]]);
    });

    it('numbers the boxes in reading order and the references after them', () => {
        let layout = LayoutEditor.add(EMPTY, EditorBoxKindEnum.REFERENCE, AREA, 'r');
        layout     = LayoutEditor.add(layout, EditorBoxKindEnum.DIGIT, AREA, 'a');

        expect(LayoutEditor.boxes(layout).map((box) => box.label)).toEqual(['1', 'R1']);
    });

    it('moves and removes regions', () => {
        let layout = LayoutEditor.add(EMPTY, EditorBoxKindEnum.DIGIT, AREA, 'a');
        layout     = LayoutEditor.add(layout, EditorBoxKindEnum.DIGIT, {...AREA, x: 300}, 'b');
        layout     = LayoutEditor.move(layout, 'b', -1);

        expect(layout.regions.map((region) => region.id)).toEqual(['b', 'a']);
        expect(LayoutEditor.remove(layout, 'b').regions.map((region) => region.id)).toEqual(['a']);
    });
});
