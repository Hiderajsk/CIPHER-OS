
/* =========================================================
   CIPHER OS — DIGITAL SIGNATURE FORMAT
   File: js/digital-signature/signature-format.js

   Purpose:
   Creates and parses portable digital signature packages.

   Package format:
   - Document metadata
   - SHA-256 digest
   - RSA-PSS signature
   - Public key in SPKI format
   - Algorithm information

   Private keys are NEVER included in exported packages.

   Dependencies:
   None
========================================================= */

(function (global) {

    "use strict";

    global.CipherOS = global.CipherOS || {};

    const SignatureFormat = {

        FORMAT_NAME: "CIPHER-OS-DIGITAL-SIGNATURE",

        VERSION: 1,


        /**
         * Create a portable signature package.
         *
         * @param {Object} options
         * @returns {Object}
         */
        create(options = {}) {

            const {
                fileName,
                fileSize,
                digest,
                signature,
                publicKey
            } = options;

            if (!fileName || typeof fileName !== "string") {
                throw new Error("Document filename is required.");
            }

            if (!Number.isSafeInteger(fileSize) || fileSize <= 0) {
                throw new Error("Invalid document size.");
            }

            if (!/^[0-9A-F]{64}$/.test(digest || "")) {
                throw new Error("Invalid SHA-256 digest.");
            }

            if (!signature || typeof signature !== "string") {
                throw new Error("Signature data is missing.");
            }

            if (!publicKey || typeof publicKey !== "string") {
                throw new Error("Public key data is missing.");
            }

            return {

                format: this.FORMAT_NAME,

                version: this.VERSION,

                createdAt: new Date().toISOString(),

                document: {

                    name: fileName,

                    size: fileSize,

                    hashAlgorithm: "SHA-256",

                    digest: digest

                },

                algorithm: {

                    signature: "RSA-PSS",

                    hash: "SHA-256",

                    modulusLength: 2048,

                    saltLength: 32

                },

                publicKey: {

                    format: "SPKI",

                    encoding: "BASE64",

                    data: publicKey

                },

                signature: {

                    encoding: "BASE64",

                    byteLength: 256,

                    data: signature

                }

            };

        },


        /**
         * Convert a signature package into JSON text.
         */
        stringify(packageData) {

            this.validate(packageData);

            return JSON.stringify(packageData, null, 4);

        },


        /**
         * Parse a JSON signature package.
         */
        parse(jsonText) {

            if (typeof jsonText !== "string" || !jsonText.trim()) {
                throw new Error("Signature package is empty.");
            }

            let packageData;

            try {

                packageData = JSON.parse(jsonText);

            } catch (error) {

                throw new Error(
                    "Invalid signature package. The JSON file is malformed."
                );

            }

            this.validate(packageData);

            return packageData;

        },


        /**
         * Validate package structure and supported algorithms.
         *
         * Imported package fields are treated as untrusted data.
         */
        validate(data) {

            if (!data || typeof data !== "object" || Array.isArray(data)) {
                throw new Error("Invalid signature package.");
            }

            if (data.format !== this.FORMAT_NAME) {
                throw new Error("Unsupported signature package format.");
            }

            if (data.version !== this.VERSION) {
                throw new Error("Unsupported signature package version.");
            }

            if (!data.document || !data.algorithm ||
                !data.publicKey || !data.signature) {
                throw new Error("Signature package is incomplete.");
            }

            if (
                data.algorithm.signature !== "RSA-PSS" ||
                data.algorithm.hash !== "SHA-256" ||
                data.algorithm.modulusLength !== 2048 ||
                data.algorithm.saltLength !== 32
            ) {
                throw new Error("Unsupported signature algorithm settings.");
            }

            if (
                data.publicKey.format !== "SPKI" ||
                data.publicKey.encoding !== "BASE64" ||
                typeof data.publicKey.data !== "string" ||
                !data.publicKey.data.trim()
            ) {
                throw new Error("Invalid public key information.");
            }

            if (
                data.signature.encoding !== "BASE64" ||
                typeof data.signature.data !== "string" ||
                !data.signature.data.trim()
            ) {
                throw new Error("Invalid signature information.");
            }

            if (
                !Number.isSafeInteger(data.signature.byteLength) ||
                data.signature.byteLength !== 256
            ) {
                throw new Error("Invalid RSA signature length.");
            }

            if (
                typeof data.document.name !== "string" ||
                !data.document.name.trim() ||
                !Number.isSafeInteger(data.document.size) ||
                data.document.size <= 0 ||
                data.document.hashAlgorithm !== "SHA-256" ||
                !/^[0-9A-F]{64}$/.test(data.document.digest || "")
            ) {
                throw new Error("Invalid document metadata.");
            }

            // Basic Base64 syntax validation.
            const base64Pattern =
                /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

            if (
                !base64Pattern.test(data.publicKey.data) ||
                !base64Pattern.test(data.signature.data)
            ) {
                throw new Error("Invalid Base64 encoding.");
            }

            if (
                typeof data.createdAt !== "string" ||
                Number.isNaN(Date.parse(data.createdAt))
            ) {
                throw new Error("Invalid signature creation date.");
            }

            return true;

        }

    };


    global.CipherOS.SignatureFormat = SignatureFormat;

})(window);
