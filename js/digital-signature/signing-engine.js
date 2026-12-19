
/* =========================================================
   CIPHER OS — DIGITAL SIGNATURE SIGNING ENGINE
   File: js/digital-signature/signing-engine.js

   Purpose:
   Generates RSA-PSS key pairs and creates digital
   signatures using the private key.

   Algorithm:
   RSA-PSS / SHA-256 / 32-byte salt
========================================================= */

(function (global) {

    "use strict";

    global.CipherOS = global.CipherOS || {};

    const SigningEngine = {

        keyPair: null,

        algorithm: {

            name: "RSA-PSS",

            modulusLength: 2048,

            publicExponent: new Uint8Array([
                0x01, 0x00, 0x01
            ]),

            hash: "SHA-256"

        },


        /**
         * Generate an RSA public/private key pair.
         */
        async generateKeys() {

            if (!crypto?.subtle) {
                throw new Error("Web Crypto API unavailable.");
            }

            this.keyPair = await crypto.subtle.generateKey(

                this.algorithm,

                true,

                ["sign", "verify"]

            );

            return this.keyPair;

        },


        /**
         * Return the generated key pair.
         */
        getKeys() {

            if (!this.keyPair) {
                throw new Error("Generate keys before signing.");
            }

            return this.keyPair;

        },


        /**
         * Sign document bytes using the private key.
         */
        async sign(data) {

            const keys = this.getKeys();

            const bytes = typeof data === "string"
                ? new TextEncoder().encode(data)
                : new Uint8Array(data);

            const signature = await crypto.subtle.sign(

                {
                    name: "RSA-PSS",
                    saltLength: 32
                },

                keys.privateKey,

                bytes

            );

            const signatureBytes = new Uint8Array(signature);

            return {

                signature: signatureBytes,

                base64: this.toBase64(signatureBytes),

                byteLength: signatureBytes.length,

                algorithm: "RSA-PSS",

                hash: "SHA-256"

            };

        },


        /**
         * Convert binary data to Base64.
         */
        toBase64(bytes) {

            let binary = "";

            bytes.forEach(byte => {
                binary += String.fromCharCode(byte);
            });

            return btoa(binary);

        },


        /**
         * Export public key in SPKI format.
         */
        async exportPublicKey() {

            const keys = this.getKeys();

            const exported = await crypto.subtle.exportKey(

                "spki",

                keys.publicKey

            );

            return this.toBase64(
                new Uint8Array(exported)
            );

        },


        /**
         * Export private key in PKCS8 format.
         *
         * Intended only for controlled educational
         * demonstrations. Never expose production secrets.
         */
        async exportPrivateKey() {

            const keys = this.getKeys();

            const exported = await crypto.subtle.exportKey(

                "pkcs8",

                keys.privateKey

            );

            return this.toBase64(
                new Uint8Array(exported)
            );

        },


        /**
         * Reset the currently generated key pair.
         */
        reset() {

            this.keyPair = null;

        }

    };


    global.CipherOS.SigningEngine = SigningEngine;

})(window);
