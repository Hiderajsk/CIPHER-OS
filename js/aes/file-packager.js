
/**
 * =========================================================
 * CIPHER OS — AES FILE PACKAGER
 * File: js/aes/file-packager.js
 *
 * Purpose:
 * Packages encrypted binary data into a portable
 * .cipher file.
 *
 * Package layout:
 *
 * [4 bytes] Magic identifier: CIPH
 * [1 byte]  Format version
 * [4 bytes] PBKDF2 iterations
 * [16 bytes] Salt
 * [12 bytes] Initialization vector
 * [N bytes] AES-GCM encrypted payload
 *
 * Filename and MIME type are protected inside
 * the authenticated encrypted metadata.
 * =========================================================
 */

export class FilePackager {

    static MAGIC = [0x43, 0x49, 0x50, 0x48];

    static VERSION = 1;

    static HEADER_LENGTH = 37;

    /**
     * Combine package header and ciphertext.
     */
    static package({
        salt,
        iv,
        iterations,
        ciphertext
    }) {

        if (!(salt instanceof Uint8Array) || salt.length !== 16) {
            throw new Error("Invalid salt.");
        }

        if (!(iv instanceof Uint8Array) || iv.length !== 12) {
            throw new Error("Invalid initialization vector.");
        }

        if (!(ciphertext instanceof Uint8Array) ||
            ciphertext.length < 16) {

            throw new Error("Invalid encrypted payload.");
        }

        if (!Number.isInteger(iterations) ||
            iterations < 100000 ||
            iterations > 2000000) {

            throw new Error("Invalid PBKDF2 iteration count.");
        }

        const header = new Uint8Array(this.HEADER_LENGTH);

        // Magic identifier.
        header.set(this.MAGIC, 0);

        // Package version.
        header[4] = this.VERSION;

        // PBKDF2 iterations (big-endian).
        new DataView(header.buffer).setUint32(
            5,
            iterations,
            false
        );

        // Salt.
        header.set(salt, 9);

        // IV.
        header.set(iv, 25);

        const output = new Uint8Array(
            header.length + ciphertext.length
        );

        output.set(header, 0);
        output.set(ciphertext, header.length);

        return output;
    }


    /**
     * Validate and extract package components.
     */
    static unpack(data) {

        if (!(data instanceof Uint8Array)) {
            throw new Error("Invalid encrypted package.");
        }

        if (data.length <= this.HEADER_LENGTH + 15) {
            throw new Error("Encrypted package is incomplete.");
        }

        // Validate package identifier.
        for (let i = 0; i < 4; i++) {

            if (data[i] !== this.MAGIC[i]) {
                throw new Error(
                    "Invalid CIPHER package. Expected a .cipher file."
                );
            }
        }

        // Validate package version.
        if (data[4] !== this.VERSION) {
            throw new Error(
                "Unsupported CIPHER package version."
            );
        }

        const iterations = new DataView(
            data.buffer,
            data.byteOffset,
            data.byteLength
        ).getUint32(5, false);

        if (iterations < 100000 ||
            iterations > 2000000) {

            throw new Error("Invalid package parameters.");
        }

        return {

            iterations,

            salt: data.slice(9, 25),

            iv: data.slice(25, 37),

            ciphertext: data.slice(37)

        };
    }

}
