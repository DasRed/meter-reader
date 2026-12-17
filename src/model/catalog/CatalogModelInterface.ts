import type ModelTypeEnum from '@/enum/ModelTypeEnum';

export default interface CatalogModelInterface {
    downloadURL: string;
    file: string;
    quantized: boolean;
    size: number;
    type: ModelTypeEnum;
    version: number;
}
