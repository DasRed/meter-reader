import type MeterKindEnum from '@/enum/MeterKindEnum';
import type MeterHomeAssistantInterface from '@/model/meter/MeterHomeAssistantInterface';
import type MeterImageInterface from '@/model/meter/MeterImageInterface';
import type MeterPlausibilityInterface from '@/model/meter/MeterPlausibilityInterface';
import type MeterRecognitionInterface from '@/model/meter/MeterRecognitionInterface';
import type MeterSourceInterface from '@/model/meter/MeterSourceInterface';
import type MeterValueInterface from '@/model/meter/MeterValueInterface';

export default interface MeterInterface {
    enabled: boolean;
    homeAssistant: MeterHomeAssistantInterface;
    /** Lower case letters, digits and dashes; part of topics, files and URLs */
    id: string;
    image: MeterImageInterface;
    kind: MeterKindEnum;
    name: string;
    plausibility: MeterPlausibilityInterface;
    recognition: MeterRecognitionInterface;
    source: MeterSourceInterface;
    value: MeterValueInterface;
}
