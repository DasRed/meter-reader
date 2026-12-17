import type ModelSourceEnum from '@/enum/ModelSourceEnum';

export default interface ModelSelectionInterface {
    /** File name in the model repository, null = none chosen yet */
    file: string | null;
    /** Chosen by hand: the automatic update leaves it alone */
    pinned: boolean;
    source: ModelSourceEnum;
    /** Download URL when the source is URL */
    url: string;
}
