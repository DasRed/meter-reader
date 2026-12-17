export default interface MeterSourceInterface {
    /** Seconds between two readings */
    intervalSeconds: number;
    /** HTTP basic auth, empty for none */
    password: string;
    /** Further attempts when the camera does not answer */
    retries: number;
    /** Seconds to wait between attempts */
    retryDelaySeconds: number;
    timeoutSeconds: number;
    /** Snapshot URL that returns a JPEG */
    url: string;
    username: string;
}
