import type MeterKindEnum from '@/enum/MeterKindEnum';
import type MeterHomeAssistantInterface from '@/model/meter/MeterHomeAssistantInterface';
import type MeterImageInterface from '@/model/meter/MeterImageInterface';
import type MeterRecognitionInterface from '@/model/meter/MeterRecognitionInterface';
import type MeterRegisterInterface from '@/model/meter/MeterRegisterInterface';
import type MeterSourceInterface from '@/model/meter/MeterSourceInterface';

export default interface MeterInterface {
    enabled: boolean;
    /** Days the readings and their pictures are kept, 3 to 365 */
    historyDays: number;
    homeAssistant: MeterHomeAssistantInterface;
    /** Lower case letters, digits and dashes; part of topics, files and URLs */
    id: string;
    image: MeterImageInterface;
    kind: MeterKindEnum;
    name: string;
    recognition: MeterRecognitionInterface;
    /** At least one; every region belongs to one of them */
    registers: MeterRegisterInterface[];
    source: MeterSourceInterface;
}
