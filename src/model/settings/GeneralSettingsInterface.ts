export default interface GeneralSettingsInterface {
    /** Days the readings are kept */
    historyDays: number;
    /** Images kept per meter */
    imagesKept: number;
    /** Read the meters on their interval; off until the setup wizard is finished */
    schedulerEnabled: boolean;
}
