
/**
 * CIPHER OS — Hexadecimal Utilities
 *
 * Converts between hexadecimal strings and binary data.
 */

export class HexUtils {

    /**
     * Convert bytes into hexadecimal.
     */
    static bytesToHex(bytes, separator = "") {

        if (!(bytes instanceof Uint8Array)) {
            bytes = new Uint8Array(bytes);
        }

        return Array.from(bytes)
            .map(byte => byte.toString(16).padStart(2, "0"))
            .join(separator)
            .toUpperCase();
    }

    /**
     * Convert hexadecimal string into bytes.
     */
    static hexToBytes(hex) {

        if (typeof hex !== "string") {
            throw new TypeError("Hexadecimal input must be a string.");
        }

        const clean = hex.replace(/\s+/g, "");

        if (clean.length % 2 !== 0 ||
            !/^[0-9a-fA-F]*$/.test(clean)) {
            throw new Error("Invalid hexadecimal string.");
        }

        const bytes = new Uint8Array(clean.length / 2);

        for (let i = 0; i < bytes.length; i++) {

            bytes[i] = parseInt(
                clean.substring(i * 2, i * 2 + 2),
                16
            );
        }

        return bytes;
    }

    /**
     * Convert text into hexadecimal using UTF-8.
     */
    static textToHex(text, separator = "") {

        const bytes = new TextEncoder().encode(String(text));

        return this.bytesToHex(bytes, separator);
    }

    /**
     * Convert hexadecimal into UTF-8 text.
     */
    static hexToText(hex) {

        const bytes = this.hexToBytes(hex);

        return new TextDecoder("utf-8", {
            fatal: true
        }).decode(bytes);
    }

    /**
     * Check whether a string is valid hexadecimal.
     */
    static isValid(hex) {

        if (typeof hex !== "string") return false;

        const clean = hex.replace(/\s+/g, "");

        return clean.length % 2 === 0 &&
               /^[0-9a-fA-F]*$/.test(clean);
    }

    /**
     * Format hexadecimal into grouped blocks.
     */
    static format(hex, groupSize = 2) {

        if (!this.isValid(hex)) {
            throw new Error("Invalid hexadecimal input.");
        }

        if (!Number.isInteger(groupSize) || groupSize < 1) {
            throw new RangeError("Invalid group size.");
        }

        const clean = hex.replace(/\s+/g, "").toUpperCase();

        const groups = [];

        for (let i = 0; i < clean.length; i += groupSize * 2) {
            groups.push(clean.substring(i, i + groupSize * 2));
        }

        return groups.join(" ");
    }

}
