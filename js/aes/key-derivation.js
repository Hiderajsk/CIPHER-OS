
/**
 * =========================================================
 * CIPHER OS — AES KEY DERIVATION
 * File: js/aes/key-derivation.js
 *
 * Purpose:
 * Derives a secure AES-256 key from a user password.
 *
 * Algorithm:
 * PBKDF2 + SHA-256
 *
 * Security configuration:
 * - Key length: 256 bits
 * - Salt length: 128 bits
 * - Iterations: 600,000
 *
 * Uses the browser Web Crypto API.
 * =========================================================
 */

export class KeyDerivation {

    static ITERATIONS = 600000;
    static SALT_LENGTH = 16;
    static KEY_LENGTH = 256;

    /**
     * Generate a cryptographically secure random salt.
     */
    static generateSalt() {

        const salt = new Uint8Array(this.SALT_LENGTH);

        crypto.getRandomValues(salt);

        return salt;
    }

    /**
     * Derive an AES-256 key from a password and salt.
     *
     * The password itself is never used directly
     * as the AES encryption key.
     */
    static async deriveKey(password,salt, iterations = this.ITERATIONS) {

        if (typeof password !== "string" || !password) {
            throw new Error("A valid password is required.");
        }

        if (!(salt instanceof Uint8Array) ||
            salt.length !== this.SALT_LENGTH) {

            throw new Error("Invalid PBKDF2 salt.");
        }

        if (
            !Number.isInteger(iterations) ||
            iterations < 100000 ||
            iterations > 2000000
        ) {
            throw new Error("Invalid PBKDF2 iteration count.");
        }
        
        if (!globalThis.crypto?.subtle) {
            throw new Error(
                "Web Crypto API unavailable. Use HTTPS or localhost."
            );
        }

        const encoder = new TextEncoder();

        // Import password as raw key material.
        const passwordMaterial =
            await crypto.subtle.importKey(
                "raw",
                encoder.encode(password),
                "PBKDF2",
                false,
                ["deriveKey"]
            );

        // Derive a non-extractable AES-256 key.
        return await crypto.subtle.deriveKey(

            {
                name: "PBKDF2",
                salt: salt,
                iterations: iterations,
                hash: "SHA-256"
            },

            passwordMaterial,

            {
                name: "AES-GCM",
                length: this.KEY_LENGTH
            },

            false,

            ["encrypt", "decrypt"]
        );
    }

}
