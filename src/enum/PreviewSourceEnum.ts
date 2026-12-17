/** Which picture the live preview of the settings uses. */
enum PreviewSourceEnum {
    /** A new snapshot of the camera */
    CAMERA = 'camera',
    /** The camera picture of the last stored reading, or the last snapshot */
    LAST   = 'last',
}

export default PreviewSourceEnum;
