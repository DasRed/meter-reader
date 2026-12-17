/** Runs async tasks one after another. */
export default class Mutex {
    protected tail: Promise<void> = Promise.resolve();

    async run<T>(task: () => Promise<T>): Promise<T> {
        const previous                    = this.tail;
        const {promise, resolve: release} = Promise.withResolvers<void>();
        this.tail                         = promise;

        try {
            await previous;
            const result = await task();

            return result;
        }
        finally {
            release();
        }
    }
}
