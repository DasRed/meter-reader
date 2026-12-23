import EditorBoxKindEnum from '@/enum/EditorBoxKindEnum';
import RegionKindEnum from '@/enum/RegionKindEnum';
import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';
import LayoutEditor from '@/service/regions/LayoutEditor';
import {describe, expect, it} from 'vitest';

const EMPTY: MeterLayoutInterface = {
    adjustment:       {autoContrast: false, brightness: 0, contrast: 0, gamma: 1, grayscale: false, invert: false, saturation: 0, sharpness: 0},
    alignmentEnabled: false,
    capture:          [],
    meterId:          'water',
    mirrorHorizontal: false,
    mirrorVertical:   false,
    normalizeRegions: true,
    references:       [],
    regions:          [],
    registers:        [{id: 'value', label: 'Register 1'}],
    rotation:         0,
    searchRange:      20,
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

    it('numbers, moves and sorts the regions per register', () => {
        const two  = {...EMPTY, registers: [{id: 'high', label: 'High'}, {id: 'low', label: 'Low'}]};
        let layout = LayoutEditor.add(two, EditorBoxKindEnum.DIGIT, {...AREA, x: 200}, 'a', 'high');
        layout     = LayoutEditor.add(layout, EditorBoxKindEnum.DIGIT, {...AREA, x: 100}, 'b', 'low');
        layout     = LayoutEditor.add(layout, EditorBoxKindEnum.DIGIT, {...AREA, x: 100}, 'c', 'high');

        expect(LayoutEditor.boxes(layout).map((box) => box.label)).toEqual(['1.1', '2.1', '1.2']);
        expect(LayoutEditor.move(layout, 'c', -1).regions.map((region) => region.id)).toEqual(['c', 'b', 'a']);
        expect(LayoutEditor.sortLeftToRight(layout).regions.map((region) => region.id)).toEqual(['c', 'a', 'b']);
        expect(LayoutEditor.setRegister(layout, 'a', 'low').regions.map((region) => [region.id, region.register])).toEqual([['b', 'low'], ['c', 'high'], ['a', 'low']]);
    });
});
