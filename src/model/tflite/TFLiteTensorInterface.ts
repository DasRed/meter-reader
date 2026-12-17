import type TFLiteQuantizationInterface from '@/model/tflite/TFLiteQuantizationInterface';

export default interface TFLiteTensorInterface {
    /** Real values of a constant tensor (weights, biases, shapes), already dequantized; null for activations */
    constant: Float32Array | null;
    name: string;
    quantization: TFLiteQuantizationInterface | null;
    shape: number[];
    /** TFLite tensor type, see TFLiteTensorType */
    type: number;
}
