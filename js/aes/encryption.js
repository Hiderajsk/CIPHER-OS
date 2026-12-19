
/**
 * =========================================================
 * CIPHER OS — AES FILE ENCRYPTION
 * File: js/aes/encryption.js
 *
 * Purpose:
 * Encrypts files using AES-256-GCM.
 *
 * Workflow:
 * 1. Read original file bytes.
 * 2. Generate random salt and IV.
 * 3. Derive AES-256 key using PBKDF2.
 * 4. Encrypt file data and metadata.
 * 5. Package the encrypted result.
 *
 * The Web Crypto API performs the cryptographic operation.
 * =========================================================
 */

import { KeyDerivation } from "./key-derivation.js";
import { FilePackager } from "./file-packager.js";

export class AESEncryption {

    static IV_LENGTH = 12;

    /**
     * Encrypt a File object.
     */
    static async encryptFile(file, password) {

        if (!(file instanceof File)) {
            throw new Error("Please select a valid file.");
        }

        if (!password || typeof password !== "string") {
            throw new Error("Encryption password is required.");
        }

        if (!crypto?.subtle) {
            throw new Error("Web Crypto API is unavailable.");
        }

        // Generate fresh cryptographic parameters.
        const salt = KeyDerivation.generateSalt();

        const iv = crypto.getRandomValues(
            new Uint8Array(this.IV_LENGTH)
        );

        // Derive AES-256 key.
        const key = await KeyDerivation.deriveKey(
            password,
            salt
        );

        // Read original file.
        const originalData = new Uint8Array(
            await file.arrayBuffer()
        );

        // Protect filename, MIME type and original data
        // together using AES-GCM authentication.
        const metadata = {
            version: 1,
            filename: file.name,
            mimeType: file.type || "application/octet-stream",
            lastModified: file.lastModified
        };

        const metadataBytes = new TextEncoder().encode(
            JSON.stringify(metadata)
        );

        // Binary layout inside the encrypted plaintext:
        //
        // [4 bytes] Metadata length
        // [N bytes] Metadata JSON
        // [N bytes] Original file data

        const payload = new Uint8Array(
            4 + metadataBytes.length + originalData.length
        );

        new DataView(payload.buffer).setUint32(
            0,
            metadataBytes.length,
            false
        );

        payload.set(metadataBytes, 4);

        payload.set(
            originalData,
            4 + metadataBytes.length
        );

        // Encrypt authenticated payload.
        const encryptedBuffer = await crypto.subtle.encrypt(

            {
                name: "AES-GCM",
                iv: iv,
                tagLength: 128
            },

            key,

            payload

        );

        const ciphertext = new Uint8Array(encryptedBuffer);

        // Create portable encrypted package.
        const packagedData = FilePackager.package({

            salt,
            iv,

            iterations: KeyDerivation.ITERATIONS,

            ciphertext

        });

        return {

            data: packagedData,

            filename: `${file.name}.cipher`,

            size: packagedData.length,

            originalSize: file.size,

            algorithm: "AES-256-GCM",

            salt,

            iv

        };
    }

}
