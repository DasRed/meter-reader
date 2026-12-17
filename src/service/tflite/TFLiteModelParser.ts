import type TFLiteModelInterface from '@/model/tflite/TFLiteModelInterface';
import type TFLiteOperatorInterface from '@/model/tflite/TFLiteOperatorInterface';
import type TFLiteQuantizationInterface from '@/model/tflite/TFLiteQuantizationInterface';
import type TFLiteTensorInterface from '@/model/tflite/TFLiteTensorInterface';
import FlatBufferReader from '@/service/tflite/FlatBufferReader';
import TFLiteBuiltinOperator from '@/service/tflite/TFLiteBuiltinOperator';
import TFLiteException from '@/service/tflite/TFLiteException';
import TFLiteTensorType from '@/service/tflite/TFLiteTensorType';

// field indices of the TFLite schema (schema.fbs)
const MODEL_VERSION         = 0;
const MODEL_OPERATOR_CODES  = 1;
const MODEL_SUBGRAPHS       = 2;
const MODEL_DESCRIPTION     = 3;
const MODEL_BUFFERS         = 4;
const CODE_DEPRECATED       = 0;
const CODE_BUILTIN          = 3;
const SUBGRAPH_TENSORS      = 0;
const SUBGRAPH_INPUTS       = 1;
const SUBGRAPH_OUTPUTS      = 2;
const SUBGRAPH_OPERATORS    = 3;
const TENSOR_SHAPE          = 0;
const TENSOR_TYPE           = 1;
const TENSOR_BUFFER         = 2;
const TENSOR_NAME           = 3;
const TENSOR_QUANTIZATION   = 4;
const QUANTIZATION_SCALE    = 2;
const QUANTIZATION_ZERO     = 3;
const QUANTIZATION_DIM      = 6;
const OPERATOR_CODE_INDEX   = 0;
const OPERATOR_INPUTS       = 1;
const OPERATOR_OUTPUTS      = 2;
const OPERATOR_OPTIONS      = 4;
const BUFFER_DATA           = 0;

/** Reads a .tflite file (FlatBuffer) into tensors and operators; constant tensors are dequantized to real values. */
export default class TFLiteModelParser {
    protected static halfToFloat(half: number): number {
        const sign     = (half & 0x8000) === 0 ? 1 : -1;
        const exponent = (half >> 10) & 0x1f;
        const fraction = half & 0x3ff;
        if (exponent === 0) {
            return sign * 2 ** -14 * (fraction / 1024);
        }
        if (exponent === 0x1f) {
            return fraction === 0 ? sign * Infinity : Number.NaN;
        }

        return sign * 2 ** (exponent - 15) * (1 + fraction / 1024);
    }

    static parse(bytes: Uint8Array): TFLiteModelInterface {
        const reader    = new FlatBufferReader(bytes);
        const root      = reader.root();
        const subgraphs = reader.tables(root, MODEL_SUBGRAPHS);
        if (subgraphs.length === 0) {
            throw new TFLiteException('The model has no subgraph.');
        }

        const codes = reader.tables(root, MODEL_OPERATOR_CODES).map((code) => Math.max(reader.int8(code, CODE_DEPRECATED, 0), reader.int32(code, CODE_BUILTIN, 0)));
        const buffers  = reader.tables(root, MODEL_BUFFERS).map((buffer) => reader.vectorBytes(buffer, BUFFER_DATA));
        const subgraph = subgraphs[0];

        const tensors: TFLiteTensorInterface[] = reader.tables(subgraph, SUBGRAPH_TENSORS).map((tensor) => {
            const shape        = reader.vectorInt32(tensor, TENSOR_SHAPE);
            const type         = reader.int8(tensor, TENSOR_TYPE, TFLiteTensorType.FLOAT32);
            const quantization = TFLiteModelParser.readQuantization(reader, reader.table(tensor, TENSOR_QUANTIZATION));
            const data         = buffers[reader.int32(tensor, TENSOR_BUFFER, 0)] ?? null;

            return {
                constant: data === null || data.byteLength === 0 ? null : TFLiteModelParser.toReal(data, type, shape, quantization),
                name:     reader.string(tensor, TENSOR_NAME) ?? '',
                quantization,
                shape,
                type,
            };
        });

        const operators: TFLiteOperatorInterface[] = reader.tables(subgraph, SUBGRAPH_OPERATORS).map((operator) => {
            const code = codes[reader.int32(operator, OPERATOR_CODE_INDEX, 0)];
            if (code === undefined) {
                throw new TFLiteException('An operator refers to an unknown operator code.');
            }

            return {
                code,
                inputs:  reader.vectorInt32(operator, OPERATOR_INPUTS),
                options: TFLiteModelParser.readOptions(reader, code, reader.table(operator, OPERATOR_OPTIONS)),
                outputs: reader.vectorInt32(operator, OPERATOR_OUTPUTS),
            };
        });

        return {
            description: reader.string(root, MODEL_DESCRIPTION) ?? '',
            inputs:      reader.vectorInt32(subgraph, SUBGRAPH_INPUTS),
            operators,
            outputs:     reader.vectorInt32(subgraph, SUBGRAPH_OUTPUTS),
            tensors,
            version:     reader.int32(root, MODEL_VERSION, 0),
        };
    }

    protected static readOptions(reader: FlatBufferReader, code: number, table: number | null): Record<string, number | number[]> {
        if (table === null) {
            return {};
        }

        switch (code) {
            case TFLiteBuiltinOperator.CONV_2D:
                return {
                    activation: reader.int8(table, 3, 0),
                    dilationH:  reader.int32(table, 5, 1),
                    dilationW:  reader.int32(table, 4, 1),
                    padding:    reader.int8(table, 0, 0),
                    strideH:    reader.int32(table, 2, 1),
                    strideW:    reader.int32(table, 1, 1),
                };
            case TFLiteBuiltinOperator.DEPTHWISE_CONV_2D:
                return {
                    activation:      reader.int8(table, 4, 0),
                    depthMultiplier: reader.int32(table, 3, 1),
                    dilationH:       reader.int32(table, 6, 1),
                    dilationW:       reader.int32(table, 5, 1),
                    padding:         reader.int8(table, 0, 0),
                    strideH:         reader.int32(table, 2, 1),
                    strideW:         reader.int32(table, 1, 1),
                };
            case TFLiteBuiltinOperator.AVERAGE_POOL_2D:
            case TFLiteBuiltinOperator.MAX_POOL_2D:
                return {
                    activation: reader.int8(table, 5, 0),
                    filterH:    reader.int32(table, 4, 1),
                    filterW:    reader.int32(table, 3, 1),
                    padding:    reader.int8(table, 0, 0),
                    strideH:    reader.int32(table, 2, 1),
                    strideW:    reader.int32(table, 1, 1),
                };
            case TFLiteBuiltinOperator.FULLY_CONNECTED:
                return {activation: reader.int8(table, 0, 0), keepNumDims: reader.uint8(table, 2, 0)};
            case TFLiteBuiltinOperator.ADD:
            case TFLiteBuiltinOperator.MUL:
            case TFLiteBuiltinOperator.SUB:
                return {activation: reader.int8(table, 0, 0)};
            case TFLiteBuiltinOperator.CONCATENATION:
                return {activation: reader.int8(table, 1, 0), axis: reader.int32(table, 0, 0)};
            case TFLiteBuiltinOperator.SOFTMAX:
                return {beta: reader.float32(table, 0, 1)};
            case TFLiteBuiltinOperator.LEAKY_RELU:
                return {alpha: reader.float32(table, 0, 0)};
            case TFLiteBuiltinOperator.RESHAPE:
                return {newShape: reader.vectorInt32(table, 0)};
            case TFLiteBuiltinOperator.MEAN:
                return {keepDims: reader.uint8(table, 0, 0)};
            case TFLiteBuiltinOperator.SQUEEZE:
                return {squeezeDims: reader.vectorInt32(table, 0)};
            default:
                return {};
        }
    }

    protected static readQuantization(reader: FlatBufferReader, table: number | null): TFLiteQuantizationInterface | null {
        if (table === null) {
            return null;
        }

        const scale = reader.vectorFloat32(table, QUANTIZATION_SCALE);
        if (scale.length === 0) {
            return null;
        }

        return {
            dimension: reader.int32(table, QUANTIZATION_DIM, 0),
            scale,
            zeroPoint: reader.vectorInt64(table, QUANTIZATION_ZERO),
        };
    }

    /** Converts the raw buffer of a constant tensor to real values, quantized values with their scale and zero point. */
    protected static toReal(data: Uint8Array, type: number, shape: number[], quantization: TFLiteQuantizationInterface | null): Float32Array {
        const view  = new DataView(data.buffer, data.byteOffset, data.byteLength);
        const sizes: Record<number, number> = {
            [TFLiteTensorType.FLOAT16]: 2,
            [TFLiteTensorType.FLOAT32]: 4,
            [TFLiteTensorType.FLOAT64]: 8,
            [TFLiteTensorType.INT16]:   2,
            [TFLiteTensorType.INT32]:   4,
            [TFLiteTensorType.INT64]:   8,
            [TFLiteTensorType.INT8]:    1,
            [TFLiteTensorType.UINT8]:   1,
            [TFLiteTensorType.BOOL]:    1,
        };
        const size  = sizes[type];
        if (size === undefined) {
            throw new TFLiteException(`Tensor type ${type} is not supported.`);
        }

        const count  = data.byteLength / size;
        const result = new Float32Array(count);
        for (let i = 0; i < count; i++) {
            result[i] = TFLiteModelParser.readScalar(view, type, i * size);
        }

        if (quantization === null || type === TFLiteTensorType.FLOAT32 || type === TFLiteTensorType.FLOAT16) {
            return result;
        }

        // per channel: the scale changes along the quantized dimension
        const channels = quantization.scale.length;
        let inner      = 1;
        for (let axis = quantization.dimension + 1; axis < shape.length; axis++) {
            inner *= shape[axis];
        }
        for (let i = 0; i < count; i++) {
            const channel = channels === 1 ? 0 : Math.floor(i / inner) % channels;
            result[i]     = (result[i] - (quantization.zeroPoint[channel] ?? 0)) * quantization.scale[channel];
        }

        return result;
    }

    protected static readScalar(view: DataView, type: number, offset: number): number {
        switch (type) {
            case TFLiteTensorType.FLOAT16:
                return TFLiteModelParser.halfToFloat(view.getUint16(offset, true));
            case TFLiteTensorType.FLOAT64:
                return view.getFloat64(offset, true);
            case TFLiteTensorType.INT16:
                return view.getInt16(offset, true);
            case TFLiteTensorType.INT32:
                return view.getInt32(offset, true);
            case TFLiteTensorType.INT64:
                return Number(view.getBigInt64(offset, true));
            case TFLiteTensorType.INT8:
                return view.getInt8(offset);
            case TFLiteTensorType.UINT8:
            case TFLiteTensorType.BOOL:
                return view.getUint8(offset);
            default:
                return view.getFloat32(offset, true);
        }
    }
}
