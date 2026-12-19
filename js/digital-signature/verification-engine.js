
/* =========================================================
   CIPHER OS — DIGITAL SIGNATURE VERIFICATION ENGINE
   File: js/digital-signature/verification-engine.js

   Purpose:
   Verifies RSA-PSS signatures using the corresponding
   public key and SHA-256.

   A modified document must fail verification against
   the original signature.
========================================================= */

(function (global) {

    "use strict";

    global.CipherOS = global.CipherOS || {};

    const VerificationEngine = {


        /**
         * Verify a document signature.
         *
         * @param {CryptoKey} publicKey
         * @param {Uint8Array} signature
         * @param {string|Uint8Array} document
         */
        async verify(publicKey, signature, document) {

            if (!publicKey) {
                throw new Error("Public key is missing.");
            }

            if (!signature) {
                throw new Error("Digital signature is missing.");
            }

            const bytes = typeof document === "string"
                ? new TextEncoder().encode(document)
                : new Uint8Array(document);

            const valid = await crypto.subtle.verify(

                {
                    name: "RSA-PSS",
                    saltLength: 32
                },

                publicKey,

                signature,

                bytes

            );

            return {

                valid,

                status: valid ? "VALID" : "INVALID",

                message: valid
                    ? "Signature successfully verified."
                    : "Signature verification failed.",

                algorithm: "RSA-PSS",

                hash: "SHA-256",

                checkedBytes: bytes.length

            };

        },


        /**
         * Import a public key from Base64 SPKI data.
         */
        async importPublicKey(base64) {

            if (typeof base64 !== "string" || !base64.trim()) {
                throw new Error("Invalid public key.");
            }

            const binary = atob(base64);

            const bytes = Uint8Array.from(
                binary,
                char => char.charCodeAt(0)
            );

            return crypto.subtle.importKey(

                "spki",

                bytes,

                {
                    name: "RSA-PSS",
                    hash: "SHA-256"
                },

                true,

                ["verify"]

            );

        },


        /**
         * Decode Base64 signature data.
         */
        fromBase64(base64) {

            const binary = atob(base64);

            return Uint8Array.from(
                binary,
                char => char.charCodeAt(0)
            );

        }

    };


    global.CipherOS.VerificationEngine = VerificationEngine;

})(window);
