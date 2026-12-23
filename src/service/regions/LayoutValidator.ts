import type RectangleInterface from '@/model/image/RectangleInterface';
import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';

const MIN_REFERENCE = 8;
const MIN_REGION    = 4;

/** Checks the layout of the editor against the picture before it is stored; returns the first problem or null. */
export default class LayoutValidator {
    protected static finite(area: RectangleInterface): boolean {
        return [area.height, area.width, area.x, area.y].every((value) => Number.isFinite(value));
    }

    /** A region may reach over the edge (the rest stays black), but must touch the picture. */
    protected static touches(area: RectangleInterface, width: number, height: number): boolean {
        return area.x < width && area.y < height && area.x + area.width > 0 && area.y + area.height > 0;
    }

    /** A reference is searched inside the picture, so it has to lie completely in it. */
    protected static inside(area: RectangleInterface, width: number, height: number): boolean {
        return area.x >= 0 && area.y >= 0 && area.x + area.width <= width && area.y + area.height <= height;
    }

    static validate(layout: MeterLayoutInterface, width: number, height: number): string | null {
        if (Number.isFinite(layout.rotation) === false || layout.rotation < 0 || layout.rotation >= 360) {
            return 'The rotation has to be between 0 and 360 degrees';
        }

        const registers = new Set(layout.registers.map((register) => register.id));
        for (const region of layout.regions) {
            if (LayoutValidator.finite(region) === false || region.width < MIN_REGION || region.height < MIN_REGION) {
                return 'A region is too small';
            }
            if (LayoutValidator.touches(region, width, height) === false) {
                return 'A region lies outside the picture';
            }
            if (registers.has(region.register) === false) {
                return 'A region belongs to no register';
            }
        }

        for (const reference of layout.references) {
            if (LayoutValidator.finite(reference.area) === false || reference.area.width < MIN_REFERENCE || reference.area.height < MIN_REFERENCE) {
                return 'A reference is too small';
            }
            if (LayoutValidator.inside(reference.area, width, height) === false) {
                return 'A reference lies outside the picture';
            }
        }

        return null;
    }
}
