import type ModelTypeEnum from '@/enum/ModelTypeEnum';

export default interface ModelFileInfoInterface {
    quantized: boolean;
    type: ModelTypeEnum;
    version: number;
}
