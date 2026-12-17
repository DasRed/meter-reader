import EditorBoxKindEnum from '@/enum/EditorBoxKindEnum';
import RegionKindEnum from '@/enum/RegionKindEnum';
import type RectangleInterface from '@/model/image/RectangleInterface';
import type EditorBoxInterface from '@/model/preview/EditorBoxInterface';
import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';

/** Pure changes of the editor layout; every method returns a new layout. */
export default class LayoutEditor {
    static add(layout: MeterLayoutInterface, kind: EditorBoxKindEnum, area: RectangleInterface, id: string): MeterLayoutInterface {
        if (kind === EditorBoxKindEnum.REFERENCE) {
            return {...layout, capture: [...layout.capture, id], references: [...layout.references, {area, id}]};
        }

        const regionKind = kind === EditorBoxKindEnum.ANALOG ? RegionKindEnum.ANALOG : RegionKindEnum.DIGIT;

        return {...layout, regions: [...layout.regions, {...area, counterClockwise: false, id, kind: regionKind, name: this.nextName(layout, regionKind)}]};
    }

    static boxes(layout: MeterLayoutInterface): EditorBoxInterface[] {
        const regions = layout.regions.map((region, index) => ({
            height: region.height,
            id:     region.id,
            kind:   region.kind === RegionKindEnum.ANALOG ? EditorBoxKindEnum.ANALOG : EditorBoxKindEnum.DIGIT,
            label:  String(index + 1),
            width:  region.width,
            x:      region.x,
            y:      region.y,
        }));
        const references = layout.references.map((reference, index) => ({...reference.area, id: reference.id, kind: EditorBoxKindEnum.REFERENCE, label: `R${index + 1}`}));

        return [...regions, ...references];
    }

    /** A copy right next to a region, as far away as the region is from the one before it. */
    static duplicate(layout: MeterLayoutInterface, id: string, newId: string): MeterLayoutInterface {
        const index = layout.regions.findIndex((region) => region.id === id);
        if (index === -1) {
            return layout;
        }

        const region   = layout.regions[index];
        const previous = layout.regions.slice(0, index).toReversed().find((entry) => entry.kind === region.kind);
        const step     = previous === undefined ? Math.round(region.width * 1.6) : region.x - previous.x;
        const copy     = {...region, id: newId, name: this.nextName(layout, region.kind), x: region.x + step};
        const regions  = [...layout.regions];
        regions.splice(index + 1, 0, copy);

        return {...layout, regions};
    }

    /** First free name like dig3 or ana1, as AI-on-the-edge names its regions. */
    static nextName(layout: MeterLayoutInterface, kind: RegionKindEnum): string {
        const prefix = kind === RegionKindEnum.ANALOG ? 'ana' : 'dig';
        const names  = new Set(layout.regions.map((region) => region.name));
        let number   = 1;
        while (names.has(`${prefix}${number}`)) {
            number++;
        }

        return `${prefix}${number}`;
    }

    static move(layout: MeterLayoutInterface, id: string, direction: -1 | 1): MeterLayoutInterface {
        const index  = layout.regions.findIndex((region) => region.id === id);
        const target = index + direction;
        if (index === -1 || target < 0 || target >= layout.regions.length) {
            return layout;
        }

        const regions                     = [...layout.regions];
        [regions[index], regions[target]] = [regions[target], regions[index]];

        return {...layout, regions};
    }

    static remove(layout: MeterLayoutInterface, id: string): MeterLayoutInterface {
        return {
            ...layout,
            capture:    layout.capture.filter((entry) => entry !== id),
            references: layout.references.filter((reference) => reference.id !== id),
            regions:    layout.regions.filter((region) => region.id !== id),
        };
    }

    /** Gives all regions of the same kind the size of this one, keeping their centers. */
    static sameSize(layout: MeterLayoutInterface, id: string): MeterLayoutInterface {
        const model = layout.regions.find((region) => region.id === id);
        if (model === undefined) {
            return layout;
        }

        return {
            ...layout,
            regions: layout.regions.map((region) => {
                if (region.kind !== model.kind) {
                    return region;
                }

                return {
                    ...region,
                    height: model.height,
                    width:  model.width,
                    x:      Math.round(region.x + region.width / 2 - model.width / 2),
                    y:      Math.round(region.y + region.height / 2 - model.height / 2),
                };
            }),
        };
    }

    /** The order of the positions is the order of significance; on most meters that is left to right. */
    static sortLeftToRight(layout: MeterLayoutInterface): MeterLayoutInterface {
        return {...layout, regions: layout.regions.toSorted((first, second) => first.x + first.width / 2 - (second.x + second.width / 2))};
    }

    static update(layout: MeterLayoutInterface, id: string, area: RectangleInterface): MeterLayoutInterface {
        const reference = layout.references.find((entry) => entry.id === id);
        if (reference !== undefined) {
            return {
                ...layout,
                capture:    layout.capture.includes(id) ? layout.capture : [...layout.capture, id],
                references: layout.references.map((entry) => (entry.id === id ? {...entry, area} : entry)),
            };
        }

        return {...layout, regions: layout.regions.map((region) => (region.id === id ? {...region, ...area} : region))};
    }
}
