import type TFLiteModelInterface from '@/model/tflite/TFLiteModelInterface';
import type TFLiteOperatorInterface from '@/model/tflite/TFLiteOperatorInterface';
import type TFLiteTensorInterface from '@/model/tflite/TFLiteTensorInterface';
import type TFLiteValueInterface from '@/model/tflite/TFLiteValueInterface';
import TFLiteBuiltinOperator from '@/service/tflite/TFLiteBuiltinOperator';
import TFLiteException from '@/service/tflite/TFLiteException';
import TFLiteModelParser from '@/service/tflite/TFLiteModelParser';
import TFLiteOperations from '@/service/tflite/TFLiteOperations';
import TFLiteTensorType from '@/service/tflite/TFLiteTensorType';

const QUANTIZED_RANGES: Record<number, [number, number]> = {
    [TFLiteTensorType.INT8]:  [-128, 127],
    [TFLiteTensorType.INT16]: [-32768, 32767],
    [TFLiteTensorType.UINT8]: [0, 255],
};

/**
 * Runs a TFLite model in plain TypeScript, without native modules. Quantized models are evaluated in real values:
 * constant tensors are dequantized on load, and every quantized activation is rounded to its grid like TFLite does
 * ("fake quantization"), so the results match the integer kernels closely.
 */
export default class TFLiteInterpreter {
    protected readonly model: TFLiteModelInterface;

    get inputShape(): number[] {
        return this.tensor(this.model.inputs[0]).shape;
    }

    get outputShape(): number[] {
        return this.tensor(this.model.outputs[0]).shape;
    }

    constructor(model: TFLiteModelInterface) {
        this.model = model;

        for (const operator of model.operators) {
            if (TFLiteBuiltinOperator.nameOf(operator.code).startsWith('#')) {
                throw new TFLiteException(`Operator ${operator.code} is not supported.`);
            }
        }
    }

    static fromBytes(bytes: Uint8Array): TFLiteInterpreter {
        return new TFLiteInterpreter(TFLiteModelParser.parse(bytes));
    }

    protected execute(operator: TFLiteOperatorInterface, input: (position: number) => TFLiteValueInterface, constant: (position: number) => Float32Array | null): TFLiteValueInterface {
        const activation = (operator.options.activation as number | undefined) ?? 0;

        switch (operator.code) {
            case TFLiteBuiltinOperator.ADD:
                return TFLiteOperations.binary(input(0), input(1), activation, (a, b) => a + b);
            case TFLiteBuiltinOperator.SUB:
                return TFLiteOperations.binary(input(0), input(1), activation, (a, b) => a - b);
            case TFLiteBuiltinOperator.MUL:
                return TFLiteOperations.binary(input(0), input(1), activation, (a, b) => a * b);
            case TFLiteBuiltinOperator.CONV_2D:
                return TFLiteOperations.conv2D(input(0), input(1), constant(2), operator.options);
            case TFLiteBuiltinOperator.DEPTHWISE_CONV_2D:
                return TFLiteOperations.depthwiseConv2D(input(0), input(1), constant(2), operator.options);
            case TFLiteBuiltinOperator.FULLY_CONNECTED:
                return TFLiteOperations.fullyConnected(input(0), input(1), constant(2), operator.options);
            case TFLiteBuiltinOperator.MAX_POOL_2D:
                return TFLiteOperations.pool2D(input(0), operator.options, true);
            case TFLiteBuiltinOperator.AVERAGE_POOL_2D:
                return TFLiteOperations.pool2D(input(0), operator.options, false);
            case TFLiteBuiltinOperator.CONCATENATION:
                return TFLiteOperations.concatenation(operator.inputs.map((_, index) => input(index)), operator.options.axis as number, activation);
            case TFLiteBuiltinOperator.SOFTMAX:
                return TFLiteOperations.softmax(input(0), (operator.options.beta as number | undefined) ?? 1);
            case TFLiteBuiltinOperator.MEAN:
                return TFLiteOperations.mean(input(0), Array.from(input(1).data), operator.options.keepDims === 1);
            case TFLiteBuiltinOperator.PAD:
                return TFLiteOperations.pad(input(0), input(1).data);
            case TFLiteBuiltinOperator.RESHAPE:
            case TFLiteBuiltinOperator.SQUEEZE:
                return {data: input(0).data, shape: this.tensor(operator.outputs[0]).shape};
            case TFLiteBuiltinOperator.QUANTIZE:
            case TFLiteBuiltinOperator.DEQUANTIZE:
                // values are real already, the rounding to the grid happens after the operator
                return input(0);
            case TFLiteBuiltinOperator.RELU:
                return TFLiteOperations.unary(input(0), (value) => Math.max(0, value));
            case TFLiteBuiltinOperator.RELU6:
                return TFLiteOperations.unary(input(0), (value) => Math.min(6, Math.max(0, value)));
            case TFLiteBuiltinOperator.RELU_N1_TO_1:
                return TFLiteOperations.unary(input(0), (value) => Math.min(1, Math.max(-1, value)));
            case TFLiteBuiltinOperator.LEAKY_RELU:
                return TFLiteOperations.unary(input(0), (value) => (value >= 0 ? value : value * (operator.options.alpha as number)));
            case TFLiteBuiltinOperator.LOGISTIC:
                return TFLiteOperations.unary(input(0), (value) => 1 / (1 + Math.exp(-value)));
            case TFLiteBuiltinOperator.TANH:
                return TFLiteOperations.unary(input(0), (value) => Math.tanh(value));
            case TFLiteBuiltinOperator.HARD_SWISH:
                return TFLiteOperations.unary(input(0), (value) => value * Math.min(6, Math.max(0, value + 3)) / 6);
            default:
                throw new TFLiteException(`Operator ${TFLiteBuiltinOperator.nameOf(operator.code)} is not supported.`);
        }
    }

    /** Rounds real values to the grid of a quantized tensor and back. */
    protected quantize(value: TFLiteValueInterface, tensor: TFLiteTensorInterface): TFLiteValueInterface {
        const range = QUANTIZED_RANGES[tensor.type];
        if (range === undefined || tensor.quantization === null || tensor.quantization.scale.length !== 1) {
            return value;
        }

        const scale = tensor.quantization.scale[0];
        const zero  = tensor.quantization.zeroPoint[0] ?? 0;
        const data  = new Float32Array(value.data.length);
        for (let i = 0; i < data.length; i++) {
            const quantized = Math.min(range[1], Math.max(range[0], Math.round(value.data[i] / scale) + zero));
            data[i]         = (quantized - zero) * scale;
        }

        return {data, shape: value.shape};
    }

    /** Runs the model with the first input (NHWC as flat array) and returns the first output. */
    run(input: Float32Array): Float32Array {
        const inputTensor = this.tensor(this.model.inputs[0]);
        const expected    = inputTensor.shape.reduce((product, size) => product * size, 1);
        if (input.length !== expected) {
            throw new TFLiteException(`The input needs ${expected} values, got ${input.length}.`);
        }

        const values = new Map<number, TFLiteValueInterface>();
        values.set(this.model.inputs[0], this.quantize({data: input, shape: inputTensor.shape}, inputTensor));

        const read = (index: number): TFLiteValueInterface => {
            const known = values.get(index);
            if (known !== undefined) {
                return known;
            }

            const tensor = this.tensor(index);
            if (tensor.constant === null) {
                throw new TFLiteException(`Tensor ${tensor.name} has no value.`);
            }

            return {data: tensor.constant, shape: tensor.shape};
        };

        for (const operator of this.model.operators) {
            const result = this.execute(
                operator,
                (position) => read(operator.inputs[position]),
                (position) => {
                    const index = operator.inputs[position];

                    return index === undefined || index < 0 ? null : read(index).data;
                },
            );
            const output = this.tensor(operator.outputs[0]);
            values.set(operator.outputs[0], this.quantize(result, output));
        }

        const output = values.get(this.model.outputs[0]);
        if (output === undefined) {
            throw new TFLiteException('The model produced no output.');
        }

        return output.data;
    }

    protected tensor(index: number): TFLiteTensorInterface {
        const tensor = this.model.tensors[index];
        if (tensor === undefined) {
            throw new TFLiteException(`Tensor ${index} does not exist.`);
        }

        return tensor;
    }
}
