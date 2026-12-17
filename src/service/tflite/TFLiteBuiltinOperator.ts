/** Builtin operator codes of the TFLite schema that the interpreter supports */
export default class TFLiteBuiltinOperator {
    static readonly ADD               = 0;
    static readonly AVERAGE_POOL_2D   = 1;
    static readonly CONCATENATION     = 2;
    static readonly CONV_2D           = 3;
    static readonly DEPTHWISE_CONV_2D = 4;
    static readonly DEQUANTIZE        = 6;
    static readonly FULLY_CONNECTED   = 9;
    static readonly HARD_SWISH        = 117;
    static readonly LEAKY_RELU        = 98;
    static readonly LOGISTIC          = 14;
    static readonly MAX_POOL_2D       = 17;
    static readonly MEAN              = 40;
    static readonly MUL               = 18;
    static readonly PAD               = 34;
    static readonly QUANTIZE          = 114;
    static readonly RELU              = 19;
    static readonly RELU6             = 21;
    static readonly RELU_N1_TO_1      = 20;
    static readonly RESHAPE           = 22;
    static readonly SOFTMAX           = 25;
    static readonly SQUEEZE           = 43;
    static readonly SUB               = 41;
    static readonly TANH              = 28;

    static nameOf(code: number): string {
        for (const [key, value] of Object.entries(TFLiteBuiltinOperator)) {
            if (value === code) {
                return key;
            }
        }

        return `#${code}`;
    }
}
