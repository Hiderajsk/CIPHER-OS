
// =========================================================
// CIPHER OS — URL NORMALIZER
// File: js/qr-inspector/url-normalizer.js
//
// Responsibilities:
// 1. Standardize URL representation.
// 2. Convert internationalized domains to ASCII form.
// 3. Identify common URL obfuscation indicators.
// 4. Preserve the original URL for comparison.
// =========================================================

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};
    global.CipherOS.QRInspector =
        global.CipherOS.QRInspector || {};

    const URLNormalizer = {

        /**
         * Normalize a URL using the browser URL parser.
         */
        normalize(input) {

            try {

                const url = new URL(input);

                const originalHostname = url.hostname;

                const normalizedHostname =
                    originalHostname.toLowerCase();

                const indicators = [];

                if (originalHostname !== normalizedHostname) {
                    indicators.push({
                        code: "HOST_CASE",
                        description:
                            "Hostname converted to lowercase."
                    });
                }

                // Punycode domains use xn-- labels.
                if (normalizedHostname.includes("xn--")) {
                    indicators.push({
                        code: "IDN_DOMAIN",
                        description:
                            "Internationalized domain representation detected."
                    });
                }

                // URL percent encoding.
                if (/%[0-9a-f]{2}/i.test(input)) {
                    indicators.push({
                        code: "PERCENT_ENCODING",
                        description:
                            "Percent-encoded characters detected."
                    });
                }

                // Remove default web ports.
                if (
                    (url.protocol === "https:" && url.port === "443") ||
                    (url.protocol === "http:" && url.port === "80")
                ) {
                    url.port = "";
                }

                return {
                    valid: true,

                    original: input,

                    normalized: url.href,

                    hostname: normalizedHostname,

                    asciiHostname: normalizedHostname,

                    indicators: indicators,

                    hasUnicodeDomain:
                        /[^\x00-\x7F]/.test(originalHostname),

                    hasUserInfo:
                        Boolean(url.username || url.password)

                };

            } catch (error) {

                return {
                    valid: false,
                    reason: "Unable to normalize this URL."
                };

            }
        }

    };

    global.CipherOS.QRInspector.URLNormalizer =
        URLNormalizer;

})(window);
