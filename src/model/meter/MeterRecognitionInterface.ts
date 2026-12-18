import type ModelTypeEnum from '@/enum/ModelTypeEnum';
import type RegionInterface from '@/model/meter/RegionInterface';

export default interface MeterRecognitionInterface {
    analogModel: ModelTypeEnum;
    /** dig-cont only: a digit whose two best classes sum up below this is unreadable (N) */
    confidenceThreshold: number;
    digitModel: ModelTypeEnum;
    /** Stretches the contrast of every region on its own before it goes to the model, helps with uneven light */
    normalizeRegions: boolean;
    /** Ordered from the most to the least significant position within each register */
    regions: RegionInterface[];
}
