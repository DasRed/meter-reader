import ModelTypeEnum from '@/enum/ModelTypeEnum';
import ReadingStatusEnum from '@/enum/ReadingStatusEnum';
import RegionKindEnum from '@/enum/RegionKindEnum';
import type AlignmentResultInterface from '@/model/image/AlignmentResultInterface';
import type MeterInterface from '@/model/meter/MeterInterface';
import type ReadingInterface from '@/model/reading/ReadingInterface';
import type ReadingOutcomeInterface from '@/model/reading/ReadingOutcomeInterface';
import type RegionResultInterface from '@/model/reading/RegionResultInterface';
import type HistoryStore from '@/service/history/HistoryStore';
import ImageFetcher from '@/service/image/ImageFetcher';
import type ImageFiles from '@/service/image/ImageFiles';
import ImagePipeline from '@/service/image/ImagePipeline';
import RGBImage from '@/service/image/RGBImage';
import type Logger from '@/service/log/Logger';
import type ModelManager from '@/service/model/ModelManager';
import PlausibilityChecker from '@/service/reading/PlausibilityChecker';
import RegionClassifier from '@/service/reading/RegionClassifier';
import ValueComposer from '@/service/reading/ValueComposer';

interface MeterReaderConstructorOptionInterface {
    history: HistoryStore;
    images: ImageFiles;
    logger: Logger;
    models: ModelManager;
}

interface RecognitionInterface {
    alignment: AlignmentResultInterface | null;
    processedJPEG: Uint8Array;
    regions: RegionResultInterface[];
    text: string;
    decimals: number;
}

interface ReadOptionInterface {
    /** Picture to use instead of asking the camera */
    raw?: Uint8Array;
    /** false = only recognise, nothing is saved (test in the UI) */
    save?: boolean;
}

/** One reading of a meter: picture, recognition, composition, plausibility, history. */
export default class MeterReader {
    protected readonly history: HistoryStore;
    protected readonly images: ImageFiles;
    protected readonly logger: Logger;
    protected readonly models: ModelManager;

    constructor({history, images, logger, models}: MeterReaderConstructorOptionInterface) {
        this.history = history;
        this.images  = images;
        this.logger  = logger;
        this.models  = models;
    }

    async loadReferences(meter: MeterInterface): Promise<Map<string, RGBImage>> {
        const references = new Map<string, RGBImage>();
        for (const reference of meter.image.alignment.references) {
            const bytes = await this.images.readReference(meter.id, reference.id);
            if (bytes !== null) {
                references.set(reference.id, RGBImage.decodeJPEG(bytes));
            }
        }

        return references;
    }

    async read(meter: MeterInterface, {raw, save = true}: ReadOptionInterface = {}): Promise<ReadingOutcomeInterface> {
        const started  = performance.now();
        const time     = new Date();
        const previous = this.history.getState(meter.id);
        let bytes      = raw ?? null;

        try {
            bytes ??= await ImageFetcher.fetch(meter.source);
            const recognition = await this.recognize(meter, bytes);
            const result      = PlausibilityChecker.check({
                composed: {decimals: recognition.decimals, digits: [], text: recognition.text},
                now:      time,
                options:  meter.plausibility,
                previous,
            });

            const reading: Omit<ReadingInterface, 'id'> = {
                alignment:   recognition.alignment,
                durationMs:  performance.now() - started,
                error:       result.error,
                errorValues: result.errorValues,
                image:       null,
                meterId:     meter.id,
                rate:        result.rate,
                recognized:  result.recognized,
                regions:     recognition.regions,
                status:      result.status,
                text:        result.text,
                time:        time.toISOString(),
                value:       result.value,
            };

            if (save === false) {
                return {processedJPEG: recognition.processedJPEG, reading: {...reading, id: 0}};
            }

            if (result.status === ReadingStatusEnum.OK && result.value !== null) {
                this.history.setState({meterId: meter.id, rejectedText: null, rejections: 0, time: reading.time, value: result.value});
            }
            else if (result.status === ReadingStatusEnum.REJECTED && previous !== null) {
                const repeat = previous.rejectedText === result.text ? previous.rejections + 1 : 1;
                this.history.setState({...previous, rejectedText: result.text, rejections: repeat});
            }

            reading.image = await this.storeImages(meter, time, bytes, recognition.processedJPEG);
            const stored  = this.history.add(reading);
            this.logger.info(`${meter.id}: ${result.status} ${result.text}${result.error === null ? '' : ` (${result.error})`} in ${Math.round(reading.durationMs)} ms`);

            return {processedJPEG: recognition.processedJPEG, reading: stored};
        }
        catch (error) {
            const message                               = error instanceof Error ? error.message : String(error);
            const reading: Omit<ReadingInterface, 'id'> = {
                alignment:   null,
                durationMs:  performance.now() - started,
                error:       'Reading failed',
                errorValues: {message},
                image:       null,
                meterId:     meter.id,
                rate:        null,
                recognized:  null,
                regions:     [],
                status:      ReadingStatusEnum.ERROR,
                text:        null,
                time:        time.toISOString(),
                value:       previous?.value ?? null,
            };
            this.logger.warn(`${meter.id}: reading failed`, error);

            if (save === false) {
                return {processedJPEG: null, reading: {...reading, id: 0}};
            }
            if (bytes !== null) {
                reading.image = await this.storeImages(meter, time, bytes, null);
            }

            return {processedJPEG: null, reading: this.history.add(reading)};
        }
    }

    protected async recognize(meter: MeterInterface, bytes: Uint8Array): Promise<RecognitionInterface> {
        if (meter.recognition.regions.length === 0) {
            throw new Error('No regions defined');
        }

        const raw        = RGBImage.decodeJPEG(bytes);
        const references = await this.loadReferences(meter);
        const {alignment, processed} = ImagePipeline.process(raw, meter.image, references);

        const maxDifference = meter.image.alignment.maxDifference;
        if (alignment !== null && maxDifference > 0 && alignment.differences.some((difference) => difference > maxDifference)) {
            throw new Error(`Alignment failed, difference ${Math.max(...alignment.differences).toFixed(1)} above ${maxDifference}`);
        }

        const regions: RegionResultInterface[]                                       = [];
        const positions: {integer: boolean; kind: RegionKindEnum; value: number | null}[] = [];
        for (const region of meter.recognition.regions) {
            const type           = region.kind === RegionKindEnum.ANALOG ? meter.recognition.analogModel : meter.recognition.digitModel;
            const interpreter    = await this.models.interpreter(type);
            const [, height, width] = interpreter.inputShape;
            const output         = interpreter.run(ImagePipeline.regionInput(processed, region, {height, normalize: meter.recognition.normalizeRegions, width}));
            const classification = RegionClassifier.classify(output, region.kind === RegionKindEnum.ANALOG && region.counterClockwise, meter.recognition.confidenceThreshold);

            positions.push({integer: classification.integer || type === ModelTypeEnum.DIG_CLASS11, kind: region.kind, value: classification.value});
            regions.push({confidence: classification.confidence, digit: null, kind: region.kind, regionId: region.id, value: classification.value});
        }

        const composed = ValueComposer.compose(positions, meter.value);
        composed.digits.forEach((digit, index) => {
            regions[index].digit = digit;
        });

        return {alignment, decimals: composed.decimals, processedJPEG: processed.encodeJPEG(meter.image.jpegQuality), regions, text: composed.text};
    }

    /** Sets the value by hand, e.g. after installing or when the recognition was wrong for a while. */
    setValue(meter: MeterInterface, value: number): ReadingInterface {
        const time = new Date().toISOString();
        this.history.setState({meterId: meter.id, rejectedText: null, rejections: 0, time, value});

        return this.history.add({
            alignment:   null,
            durationMs:  0,
            error:       null,
            errorValues: {},
            image:       null,
            meterId:     meter.id,
            rate:        null,
            recognized:  null,
            regions:     [],
            status:      ReadingStatusEnum.MANUAL,
            text:        null,
            time,
            value,
        });
    }

    protected async storeImages(meter: MeterInterface, time: Date, raw: Uint8Array, processed: Uint8Array | null): Promise<string | null> {
        const name = time.toISOString().replace(/[^\d]/g, '').slice(0, 17);
        try {
            await this.images.writeReading(meter.id, name, 'raw', raw);
            if (processed !== null) {
                await this.images.writeReading(meter.id, name, 'processed', processed);
            }
        }
        catch (error) {
            this.logger.warn(`${meter.id}: images could not be stored`, error);

            return null;
        }

        return name;
    }
}
