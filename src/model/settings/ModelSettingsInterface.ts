import type ModelTypeEnum from '@/enum/ModelTypeEnum';
import type ModelSelectionInterface from '@/model/settings/ModelSelectionInterface';

export default interface ModelSettingsInterface {
    /** Installs newer versions on its own when the check finds them */
    autoUpdate: boolean;
    branch: string;
    /** Hours between two checks for new versions */
    checkIntervalHours: number;
    /** Older versions kept on disk per type, to switch back without a download */
    keepVersions: number;
    /** Folder in the repository that holds the .tflite files */
    path: string;
    /** GitHub repository owner/name */
    repository: string;
    selections: Record<ModelTypeEnum, ModelSelectionInterface>;
}
