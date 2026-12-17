import type MaxRateTypeEnum from '@/enum/MaxRateTypeEnum';

export default interface MeterPlausibilityInterface {
    /** Accepts a rejected value after it was read this many times in a row, 0 = never */
    acceptAfterRejections: number;
    allowNegative: boolean;
    /** Changes up to this many steps of the last decimal are ignored (jitter), 0 = off */
    changeThreshold: number;
    /** Largest allowed change, 0 = no limit */
    maxRate: number;
    maxRateType: MaxRateTypeEnum;
    /** The previous value is only used if it is not older, 0 = always */
    previousValueMaxAgeMinutes: number;
    /** Unreadable positions (N) are taken from the previous value */
    usePreviousForNaN: boolean;
}
