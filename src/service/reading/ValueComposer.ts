import RegionKindEnum from '@/enum/RegionKindEnum';
import type ComposedValueInterface from '@/model/reading/ComposedValueInterface';
import type MeterValueInterface from '@/model/meter/MeterValueInterface';

// tolerances of the position logic, same meaning as in AI-on-the-edge
const ANALOG_TOLERANCE       = 0.3;
const CONTINUOUS_TOLERANCE   = 0.3;
const DIGIT_BAND             = 3;
const DIGIT_UNCERTAINTY      = 0.2;
const LOWER_TRANSITION_AREA  = 0.7;
const LOWER_TRANSITION_AHEAD = 9.7;

interface PositionInterface {
    /** true if the model only knows whole digits (dig-class11) */
    integer: boolean;
    kind: RegionKindEnum;
    value: number | null;
}

/**
 * Turns the positions of all rolls and pointers into one number. A roll or pointer between two digits is decided with
 * the help of the next lower position: if that one has not passed zero yet, the higher one still shows the lower digit.
 * The logic follows the evaluation of AI-on-the-edge so that its models behave as there.
 */
export default class ValueComposer {
    static compose(positions: PositionInterface[], options: MeterValueInterface): ComposedValueInterface {
        const digits: (number | null)[] = Array.from({length: positions.length}, () => null);
        let lowerDigit: number | null   = null;
        let lowerValue: number | null   = null;
        let lowerKind: RegionKindEnum | null = null;
        let lowerPosition: number | null = null;

        for (let index = positions.length - 1; index >= 0; index--) {
            const position = positions[index];
            let digit: number | null = null;

            if (position.value !== null && position.value >= 0 && position.value < 10) {
                if (position.integer) {
                    digit = Math.floor(position.value);
                }
                else if (position.kind === RegionKindEnum.ANALOG && options.analogCarryCheck && lowerKind === RegionKindEnum.ANALOG && lowerPosition !== null) {
                    digit = ValueComposer.evaluateAnalogCarry(position.value, lowerPosition);
                }
                else if (position.kind === RegionKindEnum.ANALOG) {
                    digit = ValueComposer.evaluateAnalog(position.value, lowerDigit);
                }
                else if (lowerKind === RegionKindEnum.ANALOG && lowerValue !== null && lowerDigit !== null) {
                    digit = ValueComposer.evaluateDigitAfterAnalog(position.value, lowerValue, lowerDigit, options);
                }
                else {
                    digit = ValueComposer.evaluateDigit(position.value, lowerValue, lowerDigit);
                }
            }

            digits[index] = digit;
            lowerDigit    = digit;
            lowerValue    = position.value;
            lowerKind     = position.kind;
            lowerPosition = ValueComposer.position(position.value, digit);
        }

        let text  = digits.map((digit) => (digit === null ? 'N' : String(digit))).join('');
        const last = positions.at(-1);
        if (options.extendedResolution && last !== undefined && last.integer === false) {
            text += last.value === null ? 'N' : String(Math.floor(last.value * 10) % 10);
        }

        const shifted = ValueComposer.shift(text, options.decimalShift - (options.extendedResolution && last !== undefined && last.integer === false ? 1 : 0));

        return {
            decimals: shifted.decimals,
            digits,
            text:     options.ignoreLeadingNaN ? shifted.text.replace(/^N+(?=[\dN])/, '') : shifted.text,
        };
    }

    /** Pointer: near a digit border the lower pointer decides on which side it is. */
    protected static evaluateAnalog(value: number, lowerDigit: number | null): number {
        if (lowerDigit === null) {
            return Math.floor(value) % 10;
        }

        const low  = Math.floor(value - ANALOG_TOLERANCE);
        const high = Math.floor(value + ANALOG_TOLERANCE);
        if (low !== high) {
            if (lowerDigit <= ANALOG_TOLERANCE * 10) {
                return (high + 10) % 10;
            }
            if (lowerDigit >= 10 - ANALOG_TOLERANCE * 10) {
                return (low + 10) % 10;
            }
        }

        return (Math.floor(value) + 10) % 10;
    }

    /**
     * Pointer with a pointer as lower neighbour: the higher pointer stands at its digit plus a tenth of the lower one, so
     * the digit is the one that fits best. 3.3 with 9.8 below is 2 (2.98), 3.3 with 1.0 below stays 3 (3.1).
     */
    protected static evaluateAnalogCarry(value: number, lowerPosition: number): number {
        return (Math.round(value - lowerPosition / 10) + 10) % 10;
    }

    /** Where a position really stands after its digit was decided: a corrected one sits at the border of its digit. */
    protected static position(value: number | null, digit: number | null): number | null {
        if (value === null || digit === null) {
            return null;
        }

        const whole = (Math.floor(value) + 10) % 10;
        if (whole === digit) {
            return value;
        }

        return whole === (digit + 1) % 10 ? digit + 0.99 : digit;
    }

    /** Roll with a roll as lower neighbour. */
    protected static evaluateDigit(value: number, lowerValue: number | null, lowerDigit: number | null): number {
        const whole    = (Math.floor(value) + 10) % 10;
        const fraction = Math.floor(value * 10) % 10;

        if (lowerValue === null || lowerDigit === null) {
            // least significant position: cut the fraction, 9.996 stays 9
            return Math.floor(Math.round(value * 100) / 100) % 10;
        }

        if (lowerValue >= LOWER_TRANSITION_AREA && lowerValue <= 10 - LOWER_TRANSITION_AREA) {
            // the lower roll is far from zero, so this one should stand on a digit; round near the border
            if (fraction <= DIGIT_BAND || fraction >= 10 - DIGIT_BAND) {
                return (Math.round(value) + 10) % 10;
            }

            return whole;
        }

        if (lowerDigit <= 1) {
            // the lower roll has passed zero, this one should have moved at least halfway
            return fraction > 5 ? (whole + 1) % 10 : whole;
        }

        // the lower roll is at 9.x and has not passed zero yet
        if (lowerValue <= LOWER_TRANSITION_AHEAD || fraction >= 4) {
            return whole;
        }

        return (whole + 9) % 10;
    }

    /** Roll with a pointer as lower neighbour. */
    protected static evaluateDigitAfterAnalog(value: number, pointer: number, pointerDigit: number, options: MeterValueInterface): number {
        if (options.continuousLastDigit) {
            let position = pointer;
            if (Math.floor(position) - pointerDigit >= 5) {
                position -= 10;
            }
            else if (pointerDigit - Math.floor(position) >= 5) {
                position += 10;
            }

            // the roll should stand at its digit plus a tenth of the pointer; if it is far off (0.1 with the pointer at
            // 6.1 instead of 0.6), the roll does not turn with the pointer here and the usual rule decides
            const offset = value - position / 10;
            if (Math.abs(offset - Math.round(offset)) <= CONTINUOUS_TOLERANCE) {
                return (Math.round(offset) + 10) % 10;
            }
        }

        const fraction = Math.floor(value * 10) % 10;
        let result     = (Math.trunc(value) + 10) % 10;
        let roundedUp  = false;
        if (fraction >= 10 - DIGIT_UNCERTAINTY * 10 || (pointerDigit <= 4 && fraction >= 6)) {
            result    = (Math.round(value) + 10) % 10;
            roundedUp = true;
        }

        // the pointer has not passed zero yet, the roll is ahead
        if (roundedUp && pointerDigit >= 6 && (pointer > options.transitionStart || pointer <= 0.2)) {
            return (result + 9) % 10;
        }

        return result;
    }

    /** Moves the decimal point; negative values move it to the left. */
    static shift(digits: string, shift: number): {decimals: number; text: string} {
        if (shift >= 0) {
            return {decimals: 0, text: digits + '0'.repeat(shift)};
        }

        const decimals = -shift;
        const padded   = digits.padStart(decimals + 1, '0');

        return {decimals, text: `${padded.slice(0, padded.length - decimals)}.${padded.slice(padded.length - decimals)}`};
    }
}
