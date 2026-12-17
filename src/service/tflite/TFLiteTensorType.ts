/** Tensor types of the TFLite schema */
export default class TFLiteTensorType {
    static readonly BOOL    = 6;
    static readonly FLOAT16 = 1;
    static readonly FLOAT32 = 0;
    static readonly FLOAT64 = 10;
    static readonly INT16   = 7;
    static readonly INT32   = 2;
    static readonly INT64   = 4;
    static readonly INT8    = 9;
    static readonly UINT8   = 3;
}
