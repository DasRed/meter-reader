export default interface PreviewRegionInterface {
    confidence: number | null;
    digit: number | null;
    /** What the model sees, as data URL */
    image: string;
    regionId: string;
    value: number | null;
}
