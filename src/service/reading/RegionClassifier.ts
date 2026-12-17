interface ClassificationInterface {
    confidence: number | null;
    /** true if the model only knows whole digits */
    integer: boolean;
    value: number | null;
}

/** Turns the output of an AI-on-the-edge model into the position of a roll or pointer (0 to 9.99). */
export default class RegionClassifier {
    protected static argmax(output: Float32Array, from: number = 0, to: number = output.length): number {
        let best = from;
        for (let i = from + 1; i < to; i++) {
            if (output[i] > output[best]) {
                best = i;
            }
        }

        return best;
    }

    /** Some models end with a softmax, others return logits: both become probabilities. */
    protected static probabilities(output: Float32Array): Float32Array {
        let sum = 0;
        for (const value of output) {
            if (value < 0) {
                sum = Number.NaN;
                break;
            }
            sum += value;
        }
        // quantized softmax outputs do not add up to exactly 1
        if (sum > 0.5 && sum < 1.5) {
            return output;
        }

        const max    = Math.max(...output);
        const result = output.map((value) => Math.exp(value - max));
        const total  = result.reduce((all, value) => all + value, 0);

        return result.map((value) => value / total);
    }

    static classify(raw: Float32Array, counterClockwise: boolean, threshold: number): ClassificationInterface {
        const turn   = (value: number): number => (counterClockwise ? (10 - value) % 10 : value);
        const output = raw.length === 2 ? raw : RegionClassifier.probabilities(raw);

        switch (output.length) {
            // pointer as angle: sine and cosine
            case 2: {
                const position = ((Math.atan2(output[0], output[1]) / (Math.PI * 2) + 2) % 1) * 10;

                return {confidence: null, integer: false, value: turn(position)};
            }
            // whole digits and a class for "between two digits"
            case 11: {
                const best = RegionClassifier.argmax(output);

                return {confidence: output[best], integer: true, value: best === 10 ? null : best};
            }
            // ten classes, the share of the better neighbour gives the fraction
            case 10: {
                const best     = RegionClassifier.argmax(output);
                const plus     = output[(best + 1) % 10];
                const minus    = output[(best + 9) % 10];
                const current  = output[best];
                const upward   = plus > minus;
                const position = upward ? best + plus / (plus + current) : best - minus / (minus + current);
                const fit      = current + (upward ? plus : minus);

                return {confidence: fit, integer: false, value: fit < threshold ? null : (position + 10) % 10};
            }
            // positions in steps of 0.1
            case 100: {
                const best = RegionClassifier.argmax(output);

                return {confidence: output[best], integer: false, value: turn(best / 10)};
            }
            default:
                throw new Error(`Models with ${output.length} outputs are not supported.`);
        }
    }
}
