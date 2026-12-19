
/* =========================================================
   CIPHER OS — DIGITAL SIGNATURE HASH ENGINE
   File: js/digital-signature/hash-engine.js

   Purpose:
   Converts document content into bytes and generates
   SHA-256 message digests using the Web Crypto API.
========================================================= */

(function (global) {

    "use strict";

    global.CipherOS = global.CipherOS || {};

    const HashEngine = {

        /**
         * Convert text into UTF-8 bytes.
         */
        encode(text) {

            if (typeof text !== "string") {
                throw new TypeError("Document must be text.");
            }

            return new TextEncoder().encode(text);
        },


        /**
         * Generate a SHA-256 digest.
         */
        async hash(data) {

            if (!global.crypto?.subtle) {
                throw new Error(
                    "Web Crypto API is unavailable. Use HTTPS or localhost."
                );
            }

            const bytes = typeof data === "string"
                ? this.encode(data)
                : new Uint8Array(data);

            const digest = await crypto.subtle.digest(
                "SHA-256",
                bytes
            );

            return new Uint8Array(digest);
        },


        /**
         * Convert bytes into hexadecimal.
         */
        toHex(bytes) {

            return Array.from(bytes)
                .map(byte => byte.toString(16).padStart(2, "0"))
                .join("")
                .toUpperCase();
        },


        /**
         * Generate a complete hash report.
         */
        async generate(text) {

            const bytes = this.encode(text);

            const digest = await this.hash(bytes);

            const hex = this.toHex(digest);

            return {

                algorithm: "SHA-256",

                originalText: text,

                byteLength: bytes.length,

                bitLength: bytes.length * 8,

                bytes,

                digest,

                hex,

                digestBits: digest.length * 8

            };

        },


        /**
         * Return digest as grouped hexadecimal blocks.
         */
        formatDigest(hex) {

            return hex.match(/.{1,8}/g)?.join(" ") || "";

        }

    };


    global.CipherOS.HashEngine = HashEngine;

})(window);
