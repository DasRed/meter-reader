import MaxRateTypeEnum from '@/enum/MaxRateTypeEnum';
import ReadingStatusEnum from '@/enum/ReadingStatusEnum';
import type ComposedValueInterface from '@/model/reading/ComposedValueInterface';
import type MeterPlausibilityInterface from '@/model/meter/MeterPlausibilityInterface';
import type PlausibilityResultInterface from '@/model/reading/PlausibilityResultInterface';
import type PreviousValueInterface from '@/model/reading/PreviousValueInterface';

interface PlausibilityCheckOptionInterface {
    composed: ComposedValueInterface;
    now: Date;
    options: MeterPlausibilityInterface;
    previous: PreviousValueInterface | null;
}

/** Decides whether a recognised value is believable compared to the previous one. */
export default class PlausibilityChecker {
    static check({composed, now, options, previous}: PlausibilityCheckOptionInterface): PlausibilityResultInterface {
        const usable  = previous !== null && (options.previousValueMaxAgeMinutes === 0 || (now.getTime() - Date.parse(previous.time)) / 60000 <= options.previousValueMaxAgeMinutes) ? previous : null;
        let text      = composed.text;

        if (text.includes('N')) {
            if (options.usePreviousForNaN === false || usable === null) {
                return PlausibilityChecker.fail(ReadingStatusEnum.ERROR, 'Unreadable positions and no previous value', {text}, null, previous, text);
            }
            text = PlausibilityChecker.replaceUnreadable(text, usable.value, composed.decimals);
        }

        let value = Number.parseFloat(text);
        if (Number.isFinite(value) === false) {
            return PlausibilityChecker.fail(ReadingStatusEnum.ERROR, 'No number recognised', {text}, null, previous, text);
        }

        if (usable === null) {
            return {error: null, errorValues: {}, rate: null, recognized: value, status: ReadingStatusEnum.OK, text, value};
        }

        const step = 10 ** -composed.decimals;
        if (options.changeThreshold > 0 && composed.decimals > 0 && Math.abs(value - usable.value) <= options.changeThreshold * step + step / 1000) {
            value = usable.value;
        }

        const minutes = Math.max(1 / 60, (now.getTime() - Date.parse(usable.time)) / 60000);
        const change  = PlausibilityChecker.round(value - usable.value, composed.decimals);
        const rate    = change / minutes;
        const repeat  = usable.rejectedText === text ? usable.rejections + 1 : 1;
        const forgive = options.acceptAfterRejections > 0 && repeat >= options.acceptAfterRejections;

        if (options.allowNegative === false && change < 0 && forgive === false) {
            return PlausibilityChecker.fail(ReadingStatusEnum.REJECTED, 'Value is lower than the previous one', {previous: usable.value.toFixed(composed.decimals), value: text}, value, usable, text);
        }

        if (options.maxRate > 0 && forgive === false) {
            const measured = options.maxRateType === MaxRateTypeEnum.PER_MINUTE ? rate : change;
            if (Math.abs(measured) > options.maxRate) {
                return PlausibilityChecker.fail(ReadingStatusEnum.REJECTED, 'Change is larger than allowed', {change: change.toFixed(composed.decimals), previous: usable.value.toFixed(composed.decimals), value: text}, value, usable, text);
            }
        }

        return {error: null, errorValues: {}, rate, recognized: value, status: ReadingStatusEnum.OK, text, value};
    }

    protected static fail(status: ReadingStatusEnum, error: string, errorValues: Record<string, string>, recognized: number | null, previous: PreviousValueInterface | null, text: string): PlausibilityResultInterface {
        return {error, errorValues, rate: null, recognized, status, text, value: previous?.value ?? null};
    }

    /** Takes the digit at the same place of the previous value for every N. */
    static replaceUnreadable(text: string, previous: number, decimals: number): string {
        const formatted = previous.toFixed(decimals).padStart(text.length, '0').slice(-text.length);

        return [...text].map((character, index) => (character === 'N' ? formatted[index] : character)).join('');
    }

    protected static round(value: number, decimals: number): number {
        const factor = 10 ** decimals;

        return Math.round(value * factor) / factor;
    }
}
