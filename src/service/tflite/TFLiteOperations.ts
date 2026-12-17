import type TFLiteValueInterface from '@/model/tflite/TFLiteValueInterface';
import TFLiteException from '@/service/tflite/TFLiteException';

// activation functions of the TFLite schema
const ACTIVATION_RELU         = 1;
const ACTIVATION_RELU_N1_TO_1 = 2;
const ACTIVATION_RELU6        = 3;
const ACTIVATION_TANH         = 4;
const PADDING_SAME            = 0;

interface WindowOptionInterface {
    dilationH: number;
    dilationW: number;
    inputH: number;
    inputW: number;
    kernelH: number;
    kernelW: number;
    padding: number;
    strideH: number;
    strideW: number;
}

interface WindowInterface {
    outputH: number;
    outputW: number;
    padTop: number;
    padLeft: number;
}

/** Float implementations of the TFLite operators, tensors in NHWC like TFLite. */
export default class TFLiteOperations {
    static activate(data: Float32Array, activation: number): Float32Array {
        if (activation === 0) {
            return data;
        }

        for (let i = 0; i < data.length; i++) {
            data[i] = TFLiteOperations.activateValue(data[i], activation);
        }

        return data;
    }

    protected static activateValue(value: number, activation: number): number {
        switch (activation) {
            case ACTIVATION_RELU:
                return Math.max(0, value);
            case ACTIVATION_RELU_N1_TO_1:
                return Math.min(1, Math.max(-1, value));
            case ACTIVATION_RELU6:
                return Math.min(6, Math.max(0, value));
            case ACTIVATION_TANH:
                return Math.tanh(value);
            default:
                throw new TFLiteException(`Activation ${activation} is not supported.`);
        }
    }

    /** Element wise operation with broadcasting of the right operand (scalar, last axis or same shape). */
    static binary(left: TFLiteValueInterface, right: TFLiteValueInterface, activation: number, operation: (a: number, b: number) => number): TFLiteValueInterface {
        const [big, small, swapped] = left.data.length >= right.data.length ? [left, right, false] : [right, left, true];
        const result                = new Float32Array(big.data.length);

        if (big.data.length % small.data.length !== 0) {
            throw new TFLiteException('Broadcasting of these shapes is not supported.');
        }

        // general broadcasting over trailing axes, which covers scalar, per channel and same shape
        const size = small.data.length;
        for (let i = 0; i < big.data.length; i++) {
            const a   = big.data[i];
            const b   = small.data[size === big.data.length ? i : i % size];
            result[i] = swapped ? operation(b, a) : operation(a, b);
        }

        return {data: TFLiteOperations.activate(result, activation), shape: big.shape};
    }

    static concatenation(values: TFLiteValueInterface[], axis: number, activation: number): TFLiteValueInterface {
        const first = values[0];
        const rank  = first.shape.length;
        const dim   = axis < 0 ? axis + rank : axis;
        const outer = first.shape.slice(0, dim).reduce((product, value) => product * value, 1);
        const inner = first.shape.slice(dim + 1).reduce((product, value) => product * value, 1);
        const total = values.reduce((sum, value) => sum + value.shape[dim], 0);
        const data  = new Float32Array(outer * total * inner);

        let offset = 0;
        for (const value of values) {
            const block = value.shape[dim] * inner;
            for (let o = 0; o < outer; o++) {
                data.set(value.data.subarray(o * block, (o + 1) * block), o * total * inner + offset);
            }
            offset += block;
        }

        const shape = [...first.shape];
        shape[dim]  = total;

        return {data: TFLiteOperations.activate(data, activation), shape};
    }

    /** Filter in OHWI, bias per output channel. */
    static conv2D(input: TFLiteValueInterface, filter: TFLiteValueInterface, bias: Float32Array | null, options: Record<string, number | number[]>): TFLiteValueInterface {
        const [batches, inputH, inputW, inputC] = input.shape;
        const [outputC, kernelH, kernelW, filterC] = filter.shape;
        if (filterC !== inputC) {
            throw new TFLiteException('CONV_2D: channels of input and filter do not match.');
        }

        const window = TFLiteOperations.window({
            dilationH: options.dilationH as number,
            dilationW: options.dilationW as number,
            inputH,
            inputW,
            kernelH,
            kernelW,
            padding:   options.padding as number,
            strideH:   options.strideH as number,
            strideW:   options.strideW as number,
        });
        const data   = new Float32Array(batches * window.outputH * window.outputW * outputC);

        for (let b = 0; b < batches; b++) {
            for (let oy = 0; oy < window.outputH; oy++) {
                for (let ox = 0; ox < window.outputW; ox++) {
                    const out = ((b * window.outputH + oy) * window.outputW + ox) * outputC;
                    for (let oc = 0; oc < outputC; oc++) {
                        let sum = bias === null ? 0 : bias[oc];
                        for (let ky = 0; ky < kernelH; ky++) {
                            const iy = oy * (options.strideH as number) - window.padTop + ky * (options.dilationH as number);
                            if (iy < 0 || iy >= inputH) {
                                continue;
                            }
                            for (let kx = 0; kx < kernelW; kx++) {
                                const ix = ox * (options.strideW as number) - window.padLeft + kx * (options.dilationW as number);
                                if (ix < 0 || ix >= inputW) {
                                    continue;
                                }
                                const inBase     = ((b * inputH + iy) * inputW + ix) * inputC;
                                const filterBase = ((oc * kernelH + ky) * kernelW + kx) * inputC;
                                for (let ic = 0; ic < inputC; ic++) {
                                    sum += input.data[inBase + ic] * filter.data[filterBase + ic];
                                }
                            }
                        }
                        data[out + oc] = sum;
                    }
                }
            }
        }

        return {data: TFLiteOperations.activate(data, options.activation as number), shape: [batches, window.outputH, window.outputW, outputC]};
    }

    /** Filter in 1HWO with O = input channels * depth multiplier. */
    static depthwiseConv2D(input: TFLiteValueInterface, filter: TFLiteValueInterface, bias: Float32Array | null, options: Record<string, number | number[]>): TFLiteValueInterface {
        const [batches, inputH, inputW, inputC] = input.shape;
        const [, kernelH, kernelW, outputC]      = filter.shape;
        const multiplier                         = outputC / inputC;

        const window = TFLiteOperations.window({
            dilationH: options.dilationH as number,
            dilationW: options.dilationW as number,
            inputH,
            inputW,
            kernelH,
            kernelW,
            padding:   options.padding as number,
            strideH:   options.strideH as number,
            strideW:   options.strideW as number,
        });
        const data   = new Float32Array(batches * window.outputH * window.outputW * outputC);

        for (let b = 0; b < batches; b++) {
            for (let oy = 0; oy < window.outputH; oy++) {
                for (let ox = 0; ox < window.outputW; ox++) {
                    for (let oc = 0; oc < outputC; oc++) {
                        const ic = Math.floor(oc / multiplier);
                        let sum  = bias === null ? 0 : bias[oc];
                        for (let ky = 0; ky < kernelH; ky++) {
                            const iy = oy * (options.strideH as number) - window.padTop + ky * (options.dilationH as number);
                            if (iy < 0 || iy >= inputH) {
                                continue;
                            }
                            for (let kx = 0; kx < kernelW; kx++) {
                                const ix = ox * (options.strideW as number) - window.padLeft + kx * (options.dilationW as number);
                                if (ix < 0 || ix >= inputW) {
                                    continue;
                                }
                                sum += input.data[((b * inputH + iy) * inputW + ix) * inputC + ic] * filter.data[(ky * kernelW + kx) * outputC + oc];
                            }
                        }
                        data[((b * window.outputH + oy) * window.outputW + ox) * outputC + oc] = sum;
                    }
                }
            }
        }

        return {data: TFLiteOperations.activate(data, options.activation as number), shape: [batches, window.outputH, window.outputW, outputC]};
    }

    /** Weights in [outputs, inputs]. */
    static fullyConnected(input: TFLiteValueInterface, weights: TFLiteValueInterface, bias: Float32Array | null, options: Record<string, number | number[]>): TFLiteValueInterface {
        const [outputs, inputs] = weights.shape;
        const batches           = input.data.length / inputs;
        if (Number.isInteger(batches) === false) {
            throw new TFLiteException('FULLY_CONNECTED: input size does not match the weights.');
        }

        const data = new Float32Array(batches * outputs);
        for (let b = 0; b < batches; b++) {
            for (let o = 0; o < outputs; o++) {
                let sum = bias === null ? 0 : bias[o];
                for (let i = 0; i < inputs; i++) {
                    sum += input.data[b * inputs + i] * weights.data[o * inputs + i];
                }
                data[b * outputs + o] = sum;
            }
        }

        const shape = options.keepNumDims === 1 ? [...input.shape.slice(0, -1), outputs] : [batches, outputs];

        return {data: TFLiteOperations.activate(data, options.activation as number), shape};
    }

    static mean(input: TFLiteValueInterface, axes: number[], keepDims: boolean): TFLiteValueInterface {
        const rank    = input.shape.length;
        const reduced = new Set(axes.map((axis) => (axis < 0 ? axis + rank : axis)));
        const shape   = input.shape.map((size, axis) => (reduced.has(axis) ? 1 : size));
        const strides = TFLiteOperations.strides(input.shape);
        const outStr  = TFLiteOperations.strides(shape);
        const count   = shape.reduce((product, value) => product * value, 1);
        const data    = new Float32Array(count);
        const factor  = input.data.length / count;

        for (let i = 0; i < input.data.length; i++) {
            let rest = i;
            let out  = 0;
            for (let axis = 0; axis < rank; axis++) {
                const index = Math.floor(rest / strides[axis]);
                rest       -= index * strides[axis];
                out        += (reduced.has(axis) ? 0 : index) * outStr[axis];
            }
            data[out] += input.data[i] / factor;
        }

        return {data, shape: keepDims ? shape : input.shape.filter((_, axis) => reduced.has(axis) === false)};
    }

    static pad(input: TFLiteValueInterface, paddings: Float32Array): TFLiteValueInterface {
        const rank    = input.shape.length;
        const shape   = input.shape.map((size, axis) => size + paddings[axis * 2] + paddings[axis * 2 + 1]);
        const data    = new Float32Array(shape.reduce((product, value) => product * value, 1));
        const strides = TFLiteOperations.strides(input.shape);
        const outStr  = TFLiteOperations.strides(shape);

        for (let i = 0; i < input.data.length; i++) {
            let rest = i;
            let out  = 0;
            for (let axis = 0; axis < rank; axis++) {
                const index = Math.floor(rest / strides[axis]);
                rest       -= index * strides[axis];
                out        += (index + paddings[axis * 2]) * outStr[axis];
            }
            data[out] = input.data[i];
        }

        return {data, shape};
    }

    /** Max or average pooling; average counts only the cells inside the input like TFLite. */
    static pool2D(input: TFLiteValueInterface, options: Record<string, number | number[]>, maximum: boolean): TFLiteValueInterface {
        const [batches, inputH, inputW, channels] = input.shape;
        const kernelH                              = options.filterH as number;
        const kernelW                              = options.filterW as number;

        const window = TFLiteOperations.window({
            dilationH: 1,
            dilationW: 1,
            inputH,
            inputW,
            kernelH,
            kernelW,
            padding:   options.padding as number,
            strideH:   options.strideH as number,
            strideW:   options.strideW as number,
        });
        const data   = new Float32Array(batches * window.outputH * window.outputW * channels);

        for (let b = 0; b < batches; b++) {
            for (let oy = 0; oy < window.outputH; oy++) {
                for (let ox = 0; ox < window.outputW; ox++) {
                    for (let c = 0; c < channels; c++) {
                        let result = maximum ? -Infinity : 0;
                        let count  = 0;
                        for (let ky = 0; ky < kernelH; ky++) {
                            const iy = oy * (options.strideH as number) - window.padTop + ky;
                            if (iy < 0 || iy >= inputH) {
                                continue;
                            }
                            for (let kx = 0; kx < kernelW; kx++) {
                                const ix = ox * (options.strideW as number) - window.padLeft + kx;
                                if (ix < 0 || ix >= inputW) {
                                    continue;
                                }
                                const value = input.data[((b * inputH + iy) * inputW + ix) * channels + c];
                                result      = maximum ? Math.max(result, value) : result + value;
                                count++;
                            }
                        }
                        data[((b * window.outputH + oy) * window.outputW + ox) * channels + c] = maximum || count === 0 ? result : result / count;
                    }
                }
            }
        }

        return {data: TFLiteOperations.activate(data, options.activation as number), shape: [batches, window.outputH, window.outputW, channels]};
    }

    /** Softmax over the last axis. */
    static softmax(input: TFLiteValueInterface, beta: number): TFLiteValueInterface {
        const size = input.shape[input.shape.length - 1];
        const data = new Float32Array(input.data.length);

        for (let start = 0; start < data.length; start += size) {
            let max = -Infinity;
            for (let i = 0; i < size; i++) {
                max = Math.max(max, input.data[start + i]);
            }
            let sum = 0;
            for (let i = 0; i < size; i++) {
                data[start + i] = Math.exp((input.data[start + i] - max) * beta);
                sum            += data[start + i];
            }
            for (let i = 0; i < size; i++) {
                data[start + i] /= sum;
            }
        }

        return {data, shape: input.shape};
    }

    protected static strides(shape: number[]): number[] {
        const strides = Array.from({length: shape.length}, () => 1);
        for (let axis = shape.length - 2; axis >= 0; axis--) {
            strides[axis] = strides[axis + 1] * shape[axis + 1];
        }

        return strides;
    }

    static unary(input: TFLiteValueInterface, operation: (value: number) => number): TFLiteValueInterface {
        const data = new Float32Array(input.data.length);
        for (let i = 0; i < data.length; i++) {
            data[i] = operation(input.data[i]);
        }

        return {data, shape: input.shape};
    }

    /** Output size and padding of a sliding window like TFLite (SAME pads more at the end). */
    protected static window({dilationH, dilationW, inputH, inputW, kernelH, kernelW, padding, strideH, strideW}: WindowOptionInterface): WindowInterface {
        const effectiveH = (kernelH - 1) * dilationH + 1;
        const effectiveW = (kernelW - 1) * dilationW + 1;

        if (padding === PADDING_SAME) {
            const outputH = Math.ceil(inputH / strideH);
            const outputW = Math.ceil(inputW / strideW);

            return {
                outputH,
                outputW,
                padLeft: Math.floor(Math.max(0, (outputW - 1) * strideW + effectiveW - inputW) / 2),
                padTop:  Math.floor(Math.max(0, (outputH - 1) * strideH + effectiveH - inputH) / 2),
            };
        }

        return {
            outputH: Math.floor((inputH - effectiveH) / strideH) + 1,
            outputW: Math.floor((inputW - effectiveW) / strideW) + 1,
            padLeft: 0,
            padTop:  0,
        };
    }
}
