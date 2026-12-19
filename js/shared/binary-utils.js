
/**
 * CIPHER OS — Binary Utilities
 *
 * Shared functions for converting text, bytes and binary strings.
 * Uses UTF-8 rather than assuming every character is ASCII.
 */

export const BinaryUtils = {

    /**
     * Convert a string into UTF-8 bytes.
     */
    textToBytes(text) {
        return new TextEncoder().encode(String(text));
    },

    /**
     * Convert UTF-8 bytes back into text.
     * Fatal decoding prevents silently accepting corrupted UTF-8.
     */
    bytesToText(bytes) {
        return new TextDecoder("utf-8", { fatal: true })
            .decode(bytes);
    },

    /**
     * Convert a byte into an eight-character binary string.
     */
    byteToBinary(byte) {
        return (byte & 0xFF).toString(2).padStart(8, "0");
    },

    /**
     * Convert a byte array into a binary string.
     */
    bytesToBinary(bytes) {
        return Array.from(bytes, byte =>
            this.byteToBinary(byte)
        ).join("");
    },

    /**
     * Convert a binary string into bytes.
     * The binary string must contain complete bytes.
     */
    binaryToBytes(binary) {
        if (typeof binary !== "string" ||
            binary.length % 8 !== 0 ||
            !/^[01]*$/.test(binary)) {
            throw new TypeError("Invalid binary string.");
        }

        const bytes = new Uint8Array(binary.length / 8);

        for (let i = 0; i < bytes.length; i++) {
            bytes[i] = parseInt(
                binary.slice(i * 8, i * 8 + 8),
                2
            );
        }

        return bytes;
    },

    /**
     * Convert a byte array into a readable hexadecimal string.
     */
    bytesToHex(bytes) {
        return Array.from(bytes, byte =>
            byte.toString(16).padStart(2, "0")
        ).join(" ").toUpperCase();
    },

    /**
     * Return the individual bits of a byte.
     * Most significant bit comes first.
     */
    getBits(byte) {
        return Array.from(
            { length: 8 },
            (_, index) => (byte >> (7 - index)) & 1
        );
    }
};
