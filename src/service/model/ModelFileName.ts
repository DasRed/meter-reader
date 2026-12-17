import ModelTypeEnum from '@/enum/ModelTypeEnum';
import type ModelFileInfoInterface from '@/model/catalog/ModelFileInfoInterface';

const PATTERN = /^(ana-class100|ana-cont|dig-class100|dig-class11|dig-cont)[-_](\d+)[-_]s\d+(?:[-_](q))?\.tflite$/i;

/** Reads type, version and quantization from names like dig-cont_0900_s3_q.tflite or dig-class100-0182-s2_q.tflite. */
export default class ModelFileName {
    static isSafe(file: string): boolean {
        return /^[\w.-]+\.tflite$/i.test(file) && file.includes('..') === false;
    }

    static parse(file: string): ModelFileInfoInterface | null {
        const match = PATTERN.exec(file);
        if (match === null) {
            return null;
        }

        return {
            quantized: match[3] !== undefined,
            type:      match[1].toLowerCase() as ModelTypeEnum,
            version:   Number.parseInt(match[2], 10),
        };
    }

    /** Type of a file, also for names that only start with the type. */
    static typeOf(file: string): ModelTypeEnum | null {
        const lower = file.toLowerCase();
        const types = Object.values(ModelTypeEnum).toSorted((a, b) => b.length - a.length);

        return types.find((type) => lower.startsWith(type)) ?? null;
    }
}
