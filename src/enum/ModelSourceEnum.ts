enum ModelSourceEnum {
    /** A file of the model repository, with version and update check */
    CATALOG = 'catalog',
    /** Any URL to a .tflite file, without update check */
    URL     = 'url',
}

export default ModelSourceEnum;
