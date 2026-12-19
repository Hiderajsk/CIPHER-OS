
// =========================================================
// CIPHER OS — CONTENT CLASSIFIER
// File: js/qr-inspector/content-classifier.js
//
// Responsibilities:
// 1. Identify the type of QR payload.
// 2. Recognize common QR content formats.
// 3. Return an explainable classification.
// =========================================================

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};
    global.CipherOS.QRInspector =
        global.CipherOS.QRInspector || {};

    const ContentClassifier = {

        /**
         * Classify decoded QR content.
         */
        classify(payload) {

            const value = String(payload || "").trim();

            if (!value) {
                return this.result("EMPTY", "Empty payload");
            }

            if (/^https?:\/\//i.test(value)) {
                return this.result(
                    "URL",
                    "Web address detected"
                );
            }

            if (/^mailto:/i.test(value)) {
                return this.result(
                    "EMAIL",
                    "Email address or email action"
                );
            }

            if (/^tel:/i.test(value)) {
                return this.result(
                    "TELEPHONE",
                    "Telephone action"
                );
            }

            if (/^sms:/i.test(value)) {
                return this.result(
                    "SMS",
                    "SMS message action"
                );
            }

            if (/^WIFI:/i.test(value)) {
                return this.result(
                    "WIFI",
                    "Wireless network configuration"
                );
            }

            if (/^geo:/i.test(value)) {
                return this.result(
                    "LOCATION",
                    "Geographic location"
                );
            }

            if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
                return this.result(
                    "URI",
                    "Other URI scheme detected"
                );
            }

            if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                return this.result(
                    "EMAIL",
                    "Email address detected"
                );
            }

            return this.result(
                "TEXT",
                "Plain text content"
            );
        },

        /**
         * Standard classification object.
         */
        result(type, description) {

            return {
                type: type,
                description: description,
                isURL: type === "URL"
            };
        }

    };

    global.CipherOS.QRInspector.ContentClassifier =
        ContentClassifier;

})(window);
