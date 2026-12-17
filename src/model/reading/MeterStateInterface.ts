import type PreviousValueInterface from '@/model/reading/PreviousValueInterface';

export default interface MeterStateInterface extends PreviousValueInterface {
    meterId: string;
}
