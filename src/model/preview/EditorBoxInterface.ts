import type EditorBoxKindEnum from '@/enum/EditorBoxKindEnum';
import type RectangleInterface from '@/model/image/RectangleInterface';

/** A region or a reference as the editor draws it. */
export default interface EditorBoxInterface extends RectangleInterface {
    id: string;
    kind: EditorBoxKindEnum;
    label: string;
}
