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
import type Runtime from '@/service/runtime/Runtime';
import SettingsDefaults from '@/service/settings/SettingsDefaults';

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
        result.image.fineRotation             = layout.fineRotation;
        result.image.mirrorHorizontal         = layout.mirrorHorizontal;
        result.image.mirrorVertical           = layout.mirrorVertical;
        result.image.rotation                 = layout.rotation;
        result.recognition.normalizeRegions   = layout.normalizeRegions;
        result.recognition.regions            = layout.regions.map((region) => ({...region, ...MeterLayoutService.rounded(region)}));

        return result;
    }

    protected static dataURL(image: RGBImage, quality: number): string {
        return `data:image/jpeg;base64,${Buffer.from(image.encodeJPEG(quality)).toString('base64')}`;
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

    /** A camera picture for the editor: the camera, and if it does not answer, the picture of the last stored reading. */
    protected async editorPicture(meter: MeterInterface, refresh: boolean): Promise<{raw: Uint8Array; time: string | null}> {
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

    async preview(layout: MeterLayoutInterface, refresh: boolean): Promise<PreviewResultInterface> {
        const meter = await this.meter(layout.meterId);
        const draft = MeterLayoutService.apply(meter, layout);
        // references that are not cut yet cannot be searched
        draft.image.alignment.references = draft.image.alignment.references.filter((reference) => layout.capture.includes(reference.id) === false);

        return this.previewDraft(draft, async () => this.editorPicture(meter, refresh));
    }

    /** The picture and the recognition of a draft meter, for example the settings form before saving. */
    async previewDraft(draft: MeterInterface, load: () => Promise<{raw: Uint8Array; time: string | null}>): Promise<PreviewResultInterface> {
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
            status:      null,
            text:        null,
            value:       null,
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
        result.image                 = MeterLayoutService.dataURL(processed, 80);
        result.width                 = processed.width;

        if (draft.recognition.regions.length > 0) {
            const {reading}    = await this.runtime.reader.read(draft, {raw, save: false});
            result.error       = reading.error;
            result.errorValues = reading.errorValues;
            result.status      = reading.status;
            result.text        = reading.text;
            result.value       = reading.value;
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

    /** Stores the layout; references in capture get their pixels from the current picture, removed ones lose their file. */
    async save(layout: MeterLayoutInterface): Promise<void> {
        const meter = await this.meter(layout.meterId);
        const draft = MeterLayoutService.apply(meter, layout);

        const captured = draft.image.alignment.references.filter((reference) => layout.capture.includes(reference.id));
        if (captured.length > 0) {
            const rotated = ImagePipeline.rotate(RGBImage.decodeJPEG(await this.runtime.snapshot(meter, false)), draft.image);
            for (const reference of captured) {
                await this.runtime.images.writeReference(meter.id, reference.id, ImageTransformer.crop(rotated, reference.area).encodeJPEG(95));
            }
        }

        const kept = new Set(draft.image.alignment.references.map((reference) => reference.id));
        for (const reference of meter.image.alignment.references) {
            if (kept.has(reference.id) === false) {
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
