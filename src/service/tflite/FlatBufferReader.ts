import TFLiteException from '@/service/tflite/TFLiteException';

/**
 * Minimal reader for the FlatBuffer binary format: tables with vtables, vectors, strings and scalars. Only what the
 * TFLite schema needs, positions are absolute byte offsets in the buffer.
 */
export default class FlatBufferReader {
    protected readonly bytes: Uint8Array;
    protected readonly view: DataView;

    constructor(bytes: Uint8Array) {
        this.bytes = bytes;
        this.view  = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    }

    /** Absolute position of a field of a table, or null if the field is absent. */
    protected field(table: number, index: number): number | null {
        const vtable       = table - this.view.getInt32(table, true);
        const vtableLength = this.view.getUint16(vtable, true);
        const slot         = 4 + index * 2;
        if (slot >= vtableLength) {
            return null;
        }

        const offset = this.view.getUint16(vtable + slot, true);

        return offset === 0 ? null : table + offset;
    }

    float32(table: number, index: number, defaultValue: number): number {
        const position = this.field(table, index);

        return position === null ? defaultValue : this.view.getFloat32(position, true);
    }

    int32(table: number, index: number, defaultValue: number): number {
        const position = this.field(table, index);

        return position === null ? defaultValue : this.view.getInt32(position, true);
    }

    int8(table: number, index: number, defaultValue: number): number {
        const position = this.field(table, index);

        return position === null ? defaultValue : this.view.getInt8(position);
    }

    /** Position of the root table. */
    root(): number {
        if (this.bytes.byteLength < 8) {
            throw new TFLiteException('The model file is too small.');
        }

        return this.view.getUint32(0, true);
    }

    string(table: number, index: number): string | null {
        const vector = this.vector(table, index);
        if (vector === null) {
            return null;
        }

        return new TextDecoder().decode(this.bytes.subarray(vector.start, vector.start + vector.length));
    }

    /** Position of a sub table, or null if the field is absent. */
    table(table: number, index: number): number | null {
        const position = this.field(table, index);

        return position === null ? null : position + this.view.getUint32(position, true);
    }

    /** Positions of all tables of a vector of tables. */
    tables(table: number, index: number): number[] {
        const vector = this.vector(table, index);
        if (vector === null) {
            return [];
        }

        const result: number[] = [];
        for (let i = 0; i < vector.length; i++) {
            const position = vector.start + i * 4;
            result.push(position + this.view.getUint32(position, true));
        }

        return result;
    }

    uint8(table: number, index: number, defaultValue: number): number {
        const position = this.field(table, index);

        return position === null ? defaultValue : this.view.getUint8(position);
    }

    /** Bytes of a vector of ubyte, without copying. */
    vectorBytes(table: number, index: number): Uint8Array | null {
        const vector = this.vector(table, index);

        return vector === null ? null : this.bytes.subarray(vector.start, vector.start + vector.length);
    }

    vectorFloat32(table: number, index: number): number[] {
        const vector = this.vector(table, index);
        if (vector === null) {
            return [];
        }

        const result: number[] = [];
        for (let i = 0; i < vector.length; i++) {
            result.push(this.view.getFloat32(vector.start + i * 4, true));
        }

        return result;
    }

    vectorInt32(table: number, index: number): number[] {
        const vector = this.vector(table, index);
        if (vector === null) {
            return [];
        }

        const result: number[] = [];
        for (let i = 0; i < vector.length; i++) {
            result.push(this.view.getInt32(vector.start + i * 4, true));
        }

        return result;
    }

    vectorInt64(table: number, index: number): number[] {
        const vector = this.vector(table, index);
        if (vector === null) {
            return [];
        }

        const result: number[] = [];
        for (let i = 0; i < vector.length; i++) {
            result.push(Number(this.view.getBigInt64(vector.start + i * 8, true)));
        }

        return result;
    }

    protected vector(table: number, index: number): {length: number; start: number} | null {
        const position = this.field(table, index);
        if (position === null) {
            return null;
        }

        const vector = position + this.view.getUint32(position, true);

        return {length: this.view.getUint32(vector, true), start: vector + 4};
    }
}
