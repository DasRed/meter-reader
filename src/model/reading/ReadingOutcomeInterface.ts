import type ReadingInterface from '@/model/reading/ReadingInterface';

export default interface ReadingOutcomeInterface {
    /** Processed image as JPEG, for MQTT and previews */
    processedJPEG: Uint8Array | null;
    reading: ReadingInterface;
}
