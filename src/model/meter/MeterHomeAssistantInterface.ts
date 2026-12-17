export default interface MeterHomeAssistantInterface {
    /** Object id of the value entity, e.g. wasserzaehler_value becomes sensor.wasserzaehler_value */
    entityId: string;
    deviceClass: string;
    enabled: boolean;
    icon: string;
    /** Decimals Home Assistant shows */
    precision: number;
    publishImage: boolean;
    stateClass: string;
    unit: string;
}
