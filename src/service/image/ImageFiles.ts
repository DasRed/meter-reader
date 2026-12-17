import {mkdir, readFile, rm, unlink, writeFile} from 'node:fs/promises';
import path from 'node:path';

/** Stored JPEGs below the config folder: images/<meter>/<name>-raw.jpg and references/<meter>/<id>.jpg. */
export default class ImageFiles {
    protected readonly directory: string;

    constructor(directory: string) {
        this.directory = directory;
    }

    async deleteMeter(meterId: string): Promise<void> {
        await rm(path.join(this.directory, 'images', ImageFiles.safe(meterId)), {force: true, recursive: true});
        await rm(path.join(this.directory, 'references', ImageFiles.safe(meterId)), {force: true, recursive: true});
    }

    async deleteReading(meterId: string, name: string): Promise<void> {
        for (const variant of ['raw', 'processed']) {
            try {
                await unlink(this.readingPath(meterId, name, variant));
            }
            catch {
                // already gone
            }
        }
    }

    async deleteReference(meterId: string, id: string): Promise<void> {
        try {
            await unlink(this.referencePath(meterId, id));
        }
        catch {
            // already gone
        }
    }

    async readReading(meterId: string, name: string, variant: string): Promise<Uint8Array | null> {
        try {
            return new Uint8Array(await readFile(this.readingPath(meterId, name, variant)));
        }
        catch {
            return null;
        }
    }

    async readReference(meterId: string, id: string): Promise<Uint8Array | null> {
        try {
            return new Uint8Array(await readFile(this.referencePath(meterId, id)));
        }
        catch {
            return null;
        }
    }

    protected readingPath(meterId: string, name: string, variant: string): string {
        return path.join(this.directory, 'images', ImageFiles.safe(meterId), `${ImageFiles.safe(name)}-${ImageFiles.safe(variant)}.jpg`);
    }

    protected referencePath(meterId: string, id: string): string {
        return path.join(this.directory, 'references', ImageFiles.safe(meterId), `${ImageFiles.safe(id)}.jpg`);
    }

    /** Keeps names to letters, digits and dashes, so no path leaves the folder. */
    protected static safe(value: string): string {
        if (/^[\w-]+$/.test(value) === false) {
            throw new Error(`Invalid name "${value}"`);
        }

        return value;
    }

    async writeReading(meterId: string, name: string, variant: string, bytes: Uint8Array): Promise<void> {
        const file = this.readingPath(meterId, name, variant);
        await mkdir(path.dirname(file), {recursive: true});
        await writeFile(file, bytes);
    }

    async writeReference(meterId: string, id: string, bytes: Uint8Array): Promise<void> {
        const file = this.referencePath(meterId, id);
        await mkdir(path.dirname(file), {recursive: true});
        await writeFile(file, bytes);
    }
}
