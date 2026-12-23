import MeterKindEnum from '@/enum/MeterKindEnum';
import PreviewSourceEnum from '@/enum/PreviewSourceEnum';
import RegionKindEnum from '@/enum/RegionKindEnum';
import type MeterInterface from '@/model/meter/MeterInterface';
import type ReadingInterface from '@/model/reading/ReadingInterface';
import type MeterLayoutInterface from '@/model/preview/MeterLayoutInterface';
import type PreviewRegionInterface from '@/model/preview/PreviewRegionInterface';
import type PreviewResultInterface from '@/model/preview/PreviewResultInterface';
import ImageFetcher from '@/service/image/ImageFetcher';
import ImagePipeline from '@/service/image/ImagePipeline';
import ImageTransformer from '@/service/image/ImageTransformer';
import RGBImage from '@/service/image/RGBImage';
import LayoutValidator from '@/service/regions/LayoutValidator';
import type Runtime from '@/service/runtime/Runtime';
import SettingsDefaults from '@/service/settings/SettingsDefaults';

const JPEG_PREFIX = 'data:image/jpeg;base64,';
// a camera picture of a few megabytes as base64, the limit of the server actions is 4 MB
const MAX_PICTURE = 4 * 1024 * 1024;

const DEFAULT_SHAPES: Readonly<Record<RegionKindEnum, [number, number]>> = {
    [RegionKindEnum.ANALOG]: [32, 32],
    [RegionKindEnum.DIGIT]:  [32, 20],
};

/** Trying and saving what the region editor shows: the picture with the draft settings and the recognition on it. */
export default class MeterLayoutService {
    protected readonly runtime: Runtime;

    constructor(runtime: Runtime) {
        this.runtime = runtime;
    }

    /** The meter with the settings of the editor. */
    static apply(meter: MeterInterface, layout: MeterLayoutInterface): MeterInterface {
        const result                          = structuredClone(meter);
        result.image.adjustment               = {...layout.adjustment};
        result.image.alignment.enabled        = layout.alignmentEnabled;
        result.image.alignment.references     = layout.references.map((reference) => ({area: MeterLayoutService.rounded(reference.area), id: reference.id}));
        result.image.mirrorHorizontal         = layout.mirrorHorizontal;
        result.image.mirrorVertical           = layout.mirrorVertical;
        result.image.rotation                 = Math.round(layout.rotation * 10) / 10 % 360;
        result.recognition.normalizeRegions   = layout.normalizeRegions;
        result.recognition.regions            = layout.regions.map((region) => ({...region, ...MeterLayoutService.rounded(region)}));

        return result;
    }

    protected static dataURL(image: RGBImage, quality: number): string {
        return MeterLayoutService.jpegURL(image.encodeJPEG(quality));
    }

    protected static jpegURL(bytes: Uint8Array): string {
        return `${JPEG_PREFIX}${Buffer.from(bytes).toString('base64')}`;
    }

    /** The bytes of the editor picture the browser sends back; only a JPEG data URL is accepted. */
    static pictureBytes(picture: string): Uint8Array {
        if (picture.startsWith(JPEG_PREFIX) === false || picture.length > MAX_PICTURE) {
            throw new Error('The picture of the editor is not a JPEG');
        }

        return new Uint8Array(Buffer.from(picture.slice(JPEG_PREFIX.length), 'base64'));
    }

    protected async meter(meterId: string): Promise<MeterInterface> {
        const meter = await this.runtime.settings.getMeter(meterId);
        if (meter === null) {
            throw new Error(`Unknown meter ${meterId}.`);
        }

        return meter;
    }

    /** The camera picture of the last stored reading, null if no picture was kept. */
    protected async lastPicture(meter: MeterInterface): Promise<{raw: Uint8Array; time: string} | null> {
        const last = this.runtime.history.getReadings(meter.id, 50).find((reading) => reading.image !== null) ?? null;
        if (last === null || last.image === null) {
            return null;
        }
        const raw = await this.runtime.images.readReading(meter.id, last.image, 'raw');

        return raw === null ? null : {raw, time: last.time};
    }

    /** The camera picture for the live preview of the settings: a new snapshot or the one of the last stored reading. */
    protected async picture(meter: MeterInterface, source: PreviewSourceEnum): Promise<{raw: Uint8Array; time: string | null}> {
        if (source === PreviewSourceEnum.LAST) {
            const last = await this.lastPicture(meter);
            if (last !== null) {
                return last;
            }

            return {raw: await this.runtime.snapshot(meter, false), time: null};
        }

        return {raw: await this.runtime.snapshot(meter, true), time: null};
    }

    /**
     * The camera picture as it comes, for the editor in the browser: all settings are applied there, recognition and
     * saving get this very picture back, so what is shown is what is read and cut.
     */
    async editorPicture(meterId: string, refresh: boolean): Promise<{image: string; time: string | null}> {
        const {raw, time} = await this.cameraPicture(await this.meter(meterId), refresh);

        return {image: MeterLayoutService.jpegURL(raw), time};
    }

    /** A camera picture for the editor: the camera, and if it does not answer, the picture of the last stored reading. */
    protected async cameraPicture(meter: MeterInterface, refresh: boolean): Promise<{raw: Uint8Array; time: string | null}> {
        try {
            const raw = await this.runtime.snapshot(meter, refresh);

            return {raw, time: null};
        }
        catch (error) {
            const last = await this.lastPicture(meter);
            if (last === null) {
                throw error;
            }
            this.runtime.logger.warn(`Camera of ${meter.id} not reachable for the preview, using the picture of ${last.time}: ${error instanceof Error ? error.message : String(error)}`);

            return last;
        }
    }

    /** The recognition on the editor picture; the picture itself is drawn in the browser and not sent back. */
    async preview(layout: MeterLayoutInterface, picture: string): Promise<PreviewResultInterface> {
        const meter = await this.meter(layout.meterId);
        const draft = MeterLayoutService.apply(meter, layout);
        const raw   = MeterLayoutService.pictureBytes(picture);
        // references that are not cut yet cannot be searched
        draft.image.alignment.references = draft.image.alignment.references.filter((reference) => layout.capture.includes(reference.id) === false);

        return this.previewDraft(draft, async () => ({raw, time: null}), false);
    }

    /** The picture and the recognition of a draft meter, for example the settings form before saving. */
    async previewDraft(draft: MeterInterface, load: () => Promise<{raw: Uint8Array; time: string | null}>, withImage: boolean = true): Promise<PreviewResultInterface> {
        const started                        = performance.now();
        const result: PreviewResultInterface = {
            alignment:   null,
            durationMs:  0,
            error:       null,
            errorValues: {},
            height:      0,
            image:       '',
            pictureTime: null,
            regions:     [],
            registers:   [],
            status:      null,
            width:       0,
        };

        let raw: Uint8Array;
        try {
            const picture      = await load();
            raw                = picture.raw;
            result.pictureTime = picture.time;
        }
        catch (error) {
            return {...result, durationMs: performance.now() - started, error: 'Reading failed', errorValues: {message: error instanceof Error ? error.message : String(error)}};
        }

        const references             = await this.runtime.reader.loadReferences(draft);
        const {alignment, processed} = ImagePipeline.process(RGBImage.decodeJPEG(raw), draft.image, references);
        result.alignment             = alignment;
        result.height                = processed.height;
        result.image                 = withImage ? MeterLayoutService.dataURL(processed, 80) : '';
        result.width                 = processed.width;

        if (draft.recognition.regions.length > 0) {
            const {reading}    = await this.runtime.reader.read(draft, {raw, save: false});
            result.error       = reading.error;
            result.errorValues = reading.errorValues;
            result.registers   = reading.registers;
            result.status      = reading.status;
            result.regions     = await this.regionPreviews(draft, processed, reading);
        }
        result.durationMs = performance.now() - started;

        return result;
    }

    /** The draft meter with a picture chosen by source. */
    async previewSettings(draft: MeterInterface, source: PreviewSourceEnum): Promise<PreviewResultInterface> {
        return this.previewDraft(draft, async () => this.picture(draft, source));
    }

    /** Only the camera picture of a snapshot URL, for a meter that does not exist yet. */
    async previewSnapshot(url: string): Promise<PreviewResultInterface> {
        const draft = SettingsDefaults.meter(await this.runtime.settings.get(), 'preview', 'preview', MeterKindEnum.OTHER, {source: {url}});

        return this.previewDraft(draft, async () => ({raw: await ImageFetcher.fetch({...draft.source, retries: 0}), time: null}));
    }

    protected async regionPreviews(meter: MeterInterface, processed: RGBImage, reading: ReadingInterface): Promise<PreviewRegionInterface[]> {
        const previews: PreviewRegionInterface[] = [];
        for (const region of meter.recognition.regions) {
            const type          = region.kind === RegionKindEnum.ANALOG ? meter.recognition.analogModel : meter.recognition.digitModel;
            let [height, width] = DEFAULT_SHAPES[region.kind];
            try {
                [, height, width] = (await this.runtime.models.interpreter(type)).inputShape;
            }
            catch {
                // the model is missing, its error is shown on the reading
            }

            const image  = ImagePipeline.regionImage(processed, region, {height, normalize: meter.recognition.normalizeRegions, width});
            const scaled = ImageTransformer.resize(image, width * 3, height * 3);
            const found  = reading.regions.find((entry) => entry.regionId === region.id);
            previews.push({confidence: found?.confidence ?? null, digit: found?.digit ?? null, image: MeterLayoutService.dataURL(scaled, 90), regionId: region.id, value: found?.value ?? null});
        }

        return previews;
    }

    protected static rounded<T extends {height: number; width: number; x: number; y: number}>(area: T): {height: number; width: number; x: number; y: number} {
        return {height: Math.max(4, Math.round(area.height)), width: Math.max(4, Math.round(area.width)), x: Math.round(area.x), y: Math.round(area.y)};
    }

    /**
     * Stores the layout after checking it against the editor picture. References in capture get their pixels from that
     * picture, cut from the frame the editor shows (turned and aligned with the other references), removed ones lose
     * their file.
     */
    async save(layout: MeterLayoutInterface, picture: string): Promise<void> {
        const meter    = await this.meter(layout.meterId);
        const draft    = MeterLayoutService.apply(meter, layout);
        const captured = draft.image.alignment.references.filter((reference) => layout.capture.includes(reference.id));
        const kept     = structuredClone(draft);
        kept.image.alignment.references = draft.image.alignment.references.filter((reference) => layout.capture.includes(reference.id) === false);

        const raw       = MeterLayoutService.pictureBytes(picture);
        const {aligned} = ImagePipeline.process(RGBImage.decodeJPEG(raw), kept.image, await this.runtime.reader.loadReferences(kept));
        const problem   = LayoutValidator.validate({...layout, rotation: draft.image.rotation}, aligned.width, aligned.height);
        if (problem !== null) {
            throw new Error(problem);
        }

        for (const reference of captured) {
            await this.runtime.images.writeReference(meter.id, reference.id, ImageTransformer.crop(aligned, reference.area).encodeJPEG(95));
        }

        const remaining = new Set(draft.image.alignment.references.map((reference) => reference.id));
        for (const reference of meter.image.alignment.references) {
            if (remaining.has(reference.id) === false) {
                await this.runtime.images.deleteReference(meter.id, reference.id);
            }
        }

        await this.runtime.settings.update((settings) => {
            const index = settings.meters.findIndex((entry) => entry.id === meter.id);
            if (index !== -1) {
                settings.meters[index].image       = draft.image;
                settings.meters[index].recognition = draft.recognition;
            }
        });
    }
}
