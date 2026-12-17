enum ReadingStatusEnum {
    /** Image or recognition failed, no value */
    ERROR    = 'error',
    /** Manually set value */
    MANUAL   = 'manual',
    OK       = 'ok',
    /** Recognised, but the plausibility check kept the previous value */
    REJECTED = 'rejected',
}

export default ReadingStatusEnum;
