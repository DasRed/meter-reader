/** Width and height from the frame header of a JPEG, without decoding it. */
export default class JPEGSize {
    static of(bytes: Uint8Array): {height: number; width: number} | null {
        let offset = 2;
        while (offset + 9 < bytes.length) {
            if (bytes[offset] !== 0xff) {
                return null;
            }
            const marker = bytes[offset + 1];
            const length = (bytes[offset + 2] << 8) | bytes[offset + 3];
            // SOF0 to SOF15 without DHT (C4), JPG (C8) and DAC (CC)
            if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
                return {height: (bytes[offset + 5] << 8) | bytes[offset + 6], width: (bytes[offset + 7] << 8) | bytes[offset + 8]};
            }
            offset += 2 + length;
        }

        return null;
    }
}
