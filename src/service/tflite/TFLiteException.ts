export default class TFLiteException extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'TFLiteException';
    }
}
