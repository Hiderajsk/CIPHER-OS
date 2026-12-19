
/* =========================================================
   CIPHER OS — DIGITAL SIGNATURE KEY GENERATOR
   File: js/digital-signature/key-generator.js

   Purpose:
   Provides key generation and public-key export
   functionality for the Digital Signature application.

   Algorithm:
   RSA-PSS / SHA-256 / 2048-bit

   Dependencies:
   - signing-engine.js

   Note:
   The SigningEngine owns the actual CryptoKeyPair.
   This module acts as its key-management interface.
========================================================= */

(function (global) {

    "use strict";

    global.CipherOS = global.CipherOS || {};

    const KeyGenerator = {

        /**
         * Generate a new RSA-PSS key pair.
         *
         * Existing keys are replaced by SigningEngine.
         */
        async generate() {

            const engine = global.CipherOS.SigningEngine;

            if (!engine) {
                throw new Error("Signing engine is not loaded.");
            }

            const keyPair = await engine.generateKeys();

            if (!keyPair?.privateKey || !keyPair?.publicKey) {
                throw new Error("Key generation failed.");
            }

            return {
                publicKey: keyPair.publicKey,
                privateKey: keyPair.privateKey,
                algorithm: "RSA-PSS",
                hash: "SHA-256",
                modulusLength: 2048
            };

        },


        /**
         * Get the currently generated key pair.
         */
        getKeys() {

            const engine = global.CipherOS.SigningEngine;

            if (!engine) {
                throw new Error("Signing engine is not loaded.");
            }

            return engine.getKeys();

        },


        /**
         * Export the public key in SPKI format.
         *
         * Public keys can safely be distributed to
         * recipients for signature verification.
         */
        async exportPublicKey() {

            const engine = global.CipherOS.SigningEngine;

            if (!engine) {
                throw new Error("Signing engine is not loaded.");
            }

            return engine.exportPublicKey();

        },


        /**
         * Reset the current key pair.
         *
         * This removes the in-memory reference held
         * by the SigningEngine.
         */
        reset() {

            const engine = global.CipherOS.SigningEngine;

            if (engine) {
                engine.reset();
            }

        }

    };


    global.CipherOS.KeyGenerator = KeyGenerator;

})(window);
