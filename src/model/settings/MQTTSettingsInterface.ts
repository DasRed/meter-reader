export default interface MQTTSettingsInterface {
    /** Topic below which states, availability and commands live */
    baseTopic: string;
    clientId: string;
    discoveryEnabled: boolean;
    discoveryPrefix: string;
    enabled: boolean;
    password: string;
    /** Keep the states on the broker */
    retain: boolean;
    /** Birth topic of Home Assistant; discovery is sent again when it reports online */
    statusTopic: string;
    /** mqtt://host:1883 or mqtts://host:8883 */
    url: string;
    username: string;
}
