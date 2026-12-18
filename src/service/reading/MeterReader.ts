import ModelTypeEnum from '@/enum/ModelTypeEnum';
import ReadingStatusEnum from '@/enum/ReadingStatusEnum';
import RegionKindEnum from '@/enum/RegionKindEnum';
import type AlignmentResultInterface from '@/model/image/AlignmentResultInterface';
import type MeterInterface from '@/model/meter/MeterInterface';
import type MeterRegisterInterface from '@/model/meter/MeterRegisterInterface';
import type ReadingInterface from '@/model/reading/ReadingInterface';
import type ReadingOutcomeInterface from '@/model/reading/ReadingOutcomeInterface';
import type RegionResultInterface from '@/model/reading/RegionResultInterface';
import type RegisterResultInterface from '@/model/reading/RegisterResultInterface';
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
    /** Composed text and decimals per register id, null for a register without regions */
    registers: Map<string, {decimals: number; text: string} | null>;
}

const SEVERITY: Readonly<Record<ReadingStatusEnum, number>> = {
    [ReadingStatusEnum.MANUAL]:   0,
    [ReadingStatusEnum.OK]:       1,
    [ReadingStatusEnum.REJECTED]: 2,
    [ReadingStatusEnum.ERROR]:    3,
};

interface ReadOptionInterface {
    /** Picture to use instead of asking the camera */
    raw?: Uint8Array;
    /** false = only recognise, nothing is saved (test in the UI) */
    save?: boolean;
}

/** One reading of a meter: picture, recognition, composition and plausibility per register, history. */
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
        const started = performance.now();
        const time    = new Date();
        let bytes     = raw ?? null;

        try {
            bytes ??= await ImageFetcher.fetch(meter.source);
            const recognition = await this.recognize(meter, bytes);
            const registers   = meter.registers.map((register) => this.check(meter, register, recognition.registers.get(register.id) ?? null, time, save));

            const reading: Omit<ReadingInterface, 'id'> = {
                alignment:   recognition.alignment,
                durationMs:  performance.now() - started,
                error:       null,
                errorValues: {},
                image:       null,
                meterId:     meter.id,
                regions:     recognition.regions,
                registers,
                status:      MeterReader.worst(registers),
                time:        time.toISOString(),
            };

            if (save === false) {
                return {processedJPEG: recognition.processedJPEG, reading: {...reading, id: 0}};
            }

            reading.image = await this.storeImages(meter, time, bytes, recognition.processedJPEG);
            const stored  = this.history.add(reading);
            const summary = registers.map((result) => `${result.status} ${result.text ?? '–'}${result.error === null ? '' : ` (${result.error})`}`).join(', ');
            this.logger.info(`${meter.id}: ${summary} in ${Math.round(reading.durationMs)} ms`);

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
                regions:     [],
                registers:   meter.registers.map((register) => ({
                    error:       null,
                    errorValues: {},
                    rate:        null,
                    recognized:  null,
                    registerId:  register.id,
                    status:      ReadingStatusEnum.ERROR,
                    text:        null,
                    value:       this.history.getState(meter.id, register.id)?.value ?? null,
                })),
                status:      ReadingStatusEnum.ERROR,
                time:        time.toISOString(),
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

    /** The plausibility check of one register; with save the accepted value or the rejection is remembered. */
    protected check(meter: MeterInterface, register: MeterRegisterInterface, composed: {decimals: number; text: string} | null, time: Date, save: boolean): RegisterResultInterface {
        const previous = this.history.getState(meter.id, register.id);
        if (composed === null) {
            return {error: 'No regions defined', errorValues: {}, rate: null, recognized: null, registerId: register.id, status: ReadingStatusEnum.ERROR, text: null, value: previous?.value ?? null};
        }

        const result = PlausibilityChecker.check({composed: {decimals: composed.decimals, digits: [], text: composed.text}, now: time, options: register.plausibility, previous});
        if (save && result.status === ReadingStatusEnum.OK && result.value !== null) {
            this.history.setState({meterId: meter.id, registerId: register.id, rejectedText: null, rejections: 0, time: time.toISOString(), value: result.value});
        }
        else if (save && result.status === ReadingStatusEnum.REJECTED && previous !== null) {
            const repeat = previous.rejectedText === result.text ? previous.rejections + 1 : 1;
            this.history.setState({...previous, rejectedText: result.text, rejections: repeat});
        }

        return {...result, registerId: register.id};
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

        const regions: RegionResultInterface[]                                                         = [];
        const positions: {integer: boolean; kind: RegionKindEnum; register: string; value: number | null}[] = [];
        for (const region of meter.recognition.regions) {
            const type           = region.kind === RegionKindEnum.ANALOG ? meter.recognition.analogModel : meter.recognition.digitModel;
            const interpreter    = await this.models.interpreter(type);
            const [, height, width] = interpreter.inputShape;
            const output         = interpreter.run(ImagePipeline.regionInput(processed, region, {height, normalize: meter.recognition.normalizeRegions, width}));
            const classification = RegionClassifier.classify(output, region.kind === RegionKindEnum.ANALOG && region.counterClockwise, meter.recognition.confidenceThreshold);

            positions.push({integer: classification.integer || type === ModelTypeEnum.DIG_CLASS11, kind: region.kind, register: region.register, value: classification.value});
            regions.push({confidence: classification.confidence, digit: null, kind: region.kind, regionId: region.id, value: classification.value});
        }

        // every register is composed from its own positions, in the order of the regions
        const registers = new Map<string, {decimals: number; text: string} | null>();
        for (const register of meter.registers) {
            const indexes = positions.flatMap((position, index) => (position.register === register.id ? [index] : []));
            if (indexes.length === 0) {
                registers.set(register.id, null);
                continue;
            }

            const composed = ValueComposer.compose(indexes.map((index) => positions[index]), register.value);
            composed.digits.forEach((digit, position) => {
                regions[indexes[position]].digit = digit;
            });
            registers.set(register.id, {decimals: composed.decimals, text: composed.text});
        }

        return {alignment, processedJPEG: processed.encodeJPEG(meter.image.jpegQuality), regions, registers};
    }

    /** Sets the value of a register by hand, e.g. after installing or when the recognition was wrong for a while. */
    setValue(meter: MeterInterface, registerId: string, value: number): ReadingInterface {
        const time = new Date().toISOString();
        this.history.setState({meterId: meter.id, registerId, rejectedText: null, rejections: 0, time, value});

        return this.history.add({
            alignment:   null,
            durationMs:  0,
            error:       null,
            errorValues: {},
            image:       null,
            meterId:     meter.id,
            regions:     [],
            registers:   [{error: null, errorValues: {}, rate: null, recognized: null, registerId, status: ReadingStatusEnum.MANUAL, text: null, value}],
            status:      ReadingStatusEnum.MANUAL,
            time,
        });
    }

    /** The worst status of the registers: error before rejected before ok. */
    static worst(registers: Pick<RegisterResultInterface, 'status'>[]): ReadingStatusEnum {
        return registers.reduce<ReadingStatusEnum>((worst, register) => (SEVERITY[register.status] > SEVERITY[worst] ? register.status : worst), ReadingStatusEnum.MANUAL);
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
