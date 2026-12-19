
/**
 * =========================================================
 * CIPHER OS — AES FILE DECRYPTION
 * File: js/aes/decryption.js
 *
 * Purpose:
 * Decrypts CIPHER OS .cipher packages.
 *
 * Security:
 * AES-GCM authentication prevents returning modified
 * or incorrectly decrypted content.
 *
 * Original filename and MIME type are recovered from
 * the authenticated encrypted metadata.
 * =========================================================
 */

import { KeyDerivation } from "./key-derivation.js";
import { FilePackager } from "./file-packager.js";

export class AESDecryption {

    /**
     * Decrypt an encrypted CIPHER package.
     */
    static async decryptFile(encryptedFile, password) {

        if (!(encryptedFile instanceof File)) {
            throw new Error("Please select a valid encrypted file.");
        }

        if (!password || typeof password !== "string") {
            throw new Error("Decryption password is required.");
        }

        if (!crypto?.subtle) {
            throw new Error("Web Crypto API is unavailable.");
        }

        // Read encrypted package.
        const encryptedBytes = new Uint8Array(
            await encryptedFile.arrayBuffer()
        );

        // Extract cryptographic parameters.
        const packageData = FilePackager.unpack(
            encryptedBytes
        );

        // Derive the same key used during encryption.
        const key = await KeyDerivation.deriveKey(
            password,
            packageData.salt,
            packageData.iterations
        );

        let decryptedBuffer;

        try {

            // AES-GCM verifies the authentication tag.
            decryptedBuffer = await crypto.subtle.decrypt(

                {
                    name: "AES-GCM",
                    iv: packageData.iv,
                    tagLength: 128
                },

                key,

                packageData.ciphertext

            );

        } catch (error) {

            throw new Error(
                "Decryption failed. Incorrect password or corrupted file."
            );

        }

        const payload = new Uint8Array(decryptedBuffer);

        // Validate payload structure.
        if (payload.length < 4) {
            throw new Error("Invalid decrypted payload.");
        }

        const metadataLength = new DataView(
            payload.buffer,
            payload.byteOffset,
            payload.byteLength
        ).getUint32(0, false);

        if (metadataLength === 0 ||
            metadataLength > payload.length - 4) {

            throw new Error("Invalid encrypted file metadata.");
        }

        // Extract metadata.
        const metadataBytes = payload.slice(
            4,
            4 + metadataLength
        );

        let metadata;

        try {

            metadata = JSON.parse(
                new TextDecoder("utf-8", { fatal: true })
                    .decode(metadataBytes)
            );

        } catch {

            throw new Error("File metadata could not be recovered.");

        }

        // Validate recovered metadata.
        if (
            metadata?.version !== 1 ||
            typeof metadata.filename !== "string" ||
            !metadata.filename.trim() ||
            typeof metadata.mimeType !== "string"
        ) {

            throw new Error("Invalid file metadata.");
        }

        // Prevent path traversal or directory extraction.
        const filename = metadata.filename
            .replace(/\\/g, "/")
            .split("/")
            .pop();

        if (!filename || filename === "." || filename === "..") {
            throw new Error("Invalid original filename.");
        }

        // Recover original binary file.
        const originalData = payload.slice(
            4 + metadataLength
        );

        if (!Number.isFinite(metadata.lastModified) ||
            metadata.lastModified < 0) {

            metadata.lastModified = Date.now();
        }

        const restoredFile = new File(

            [originalData],

            filename,

            {
                type: metadata.mimeType,
                lastModified: metadata.lastModified
            }

        );

        return {

            file: restoredFile,

            filename: restoredFile.name,

            size: restoredFile.size,

            mimeType: restoredFile.type,

            algorithm: "AES-256-GCM"

        };
    }

}
