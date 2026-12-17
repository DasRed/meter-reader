export default interface MQTTStatusInterface {
    connected: boolean;
    enabled: boolean;
    error: string | null;
    url: string;
}
