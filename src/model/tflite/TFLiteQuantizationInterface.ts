export default interface TFLiteQuantizationInterface {
    /** Axis of per channel quantization, 0 for per tensor quantization */
    dimension: number;
    scale: number[];
    zeroPoint: number[];
}
