export default interface TFLiteOperatorInterface {
    /** Builtin operator code, see TFLiteBuiltinOperator */
    code: number;
    inputs: number[];
    /** Builtin options read for the operator, names as in the TFLite schema in camelCase */
    options: Record<string, number | number[]>;
    outputs: number[];
}
