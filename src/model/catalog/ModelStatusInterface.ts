import type ModelSourceEnum from '@/enum/ModelSourceEnum';
import type ModelTypeEnum from '@/enum/ModelTypeEnum';

export default interface ModelStatusInterface {
    /** Versions the repository offers for this type, newest first */
    available: string[];
    error: string | null;
    file: string | null;
    installed: boolean;
    /** Older or other files of this type that are on disk */
    installedOther: string[];
    /** Newest file of the repository with the same quantization, null if unknown */
    latest: string | null;
    /** Chosen by hand, the automatic update leaves it alone */
    pinned: boolean;
    /** Input size of the installed model, e.g. 32x20 */
    shape: string | null;
    size: number | null;
    source: ModelSourceEnum;
    type: ModelTypeEnum;
    updateAvailable: boolean;
    url: string;
    /** Whether a meter uses this type */
    used: boolean;
    version: number | null;
}
