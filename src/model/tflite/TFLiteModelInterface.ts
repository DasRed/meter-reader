import type TFLiteOperatorInterface from '@/model/tflite/TFLiteOperatorInterface';
import type TFLiteTensorInterface from '@/model/tflite/TFLiteTensorInterface';

export default interface TFLiteModelInterface {
    description: string;
    inputs: number[];
    operators: TFLiteOperatorInterface[];
    outputs: number[];
    tensors: TFLiteTensorInterface[];
    version: number;
}
