import type PreviousValueInterface from '@/model/reading/PreviousValueInterface';

/** The last accepted value of one register of a meter. */
export default interface MeterStateInterface extends PreviousValueInterface {
    meterId: string;
    registerId: string;
}
