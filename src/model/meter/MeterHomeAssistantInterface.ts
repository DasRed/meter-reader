/** Settings of the Home Assistant device of a meter; the entity id of every value sensor is set on its register. */
export default interface MeterHomeAssistantInterface {
    deviceClass: string;
    enabled: boolean;
    icon: string;
    /** Decimals Home Assistant shows */
    precision: number;
    publishImage: boolean;
    stateClass: string;
    unit: string;
}
