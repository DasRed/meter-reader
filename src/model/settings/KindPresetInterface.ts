export default interface KindPresetInterface {
    deviceClass: string;
    icon: string;
    /** Largest change per minute for the plausibility check, 0 = no limit */
    maxRate: number;
    unit: string;
}
