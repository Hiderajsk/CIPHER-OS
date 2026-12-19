
// =========================================================
// CIPHER OS — THREAT DETECTOR
// File: js/qr-inspector/threat-detector.js
//
// Responsibilities:
// 1. Detect suspicious URL characteristics.
// 2. Generate explainable security findings.
// 3. Assign weighted severity to each finding.
// 4. Avoid treating one indicator as proof of an attack.
// =========================================================

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};
    global.CipherOS.QRInspector =
        global.CipherOS.QRInspector || {};

    const ThreatDetector = {

        /**
         * Known URL shortening services.
         */
        shorteners: [
            "bit.ly",
            "tinyurl.com",
            "t.co",
            "is.gd",
            "ow.ly",
            "buff.ly",
            "cutt.ly",
            "rebrand.ly",
            "shorturl.at"
        ],

        /**
         * Analyze parsed URL information.
         */
        analyze(parsed, normalized) {

            const findings = [];

            if (!parsed || !parsed.valid) {
                return {
                    findings: findings,
                    count: 0
                };
            }

            const hostname = parsed.hostname;
            const pathname = parsed.pathname.toLowerCase();

            const add = (
                code,
                title,
                description,
                severity,
                weight
            ) => {

                findings.push({
                    code,
                    title,
                    description,
                    severity,
                    weight
                });

            };


            // -------------------------------------------------
            // 1. Insecure HTTP protocol
            // -------------------------------------------------

            if (parsed.protocol === "http") {

                add(
                    "HTTP_PROTOCOL",
                    "Unencrypted HTTP connection",
                    "The URL does not use HTTPS. Data exchanged with " +
                    "the website may not be protected in transit.",
                    "warning",
                    15
                );

            }


            // -------------------------------------------------
            // 2. IP address instead of hostname
            // -------------------------------------------------

            if (parsed.hasIPAddress) {

                add(
                    "IP_HOST",
                    "IP address used as host",
                    "The URL uses an IP address instead of a conventional " +
                    "domain name. This requires additional verification.",
                    "warning",
                    20
                );

            }


            // -------------------------------------------------
            // 3. URL shortener
            // -------------------------------------------------

            if (this.shorteners.includes(hostname)) {

                add(
                    "URL_SHORTENER",
                    "URL shortening service",
                    "The destination is hidden behind a shortened URL. " +
                    "The final destination cannot be established from " +
                    "this QR payload alone.",
                    "warning",
                    15
                );

            }


            // -------------------------------------------------
            // 4. Suspicious path keywords
            // -------------------------------------------------

            const suspiciousWords = [
                "login",
                "signin",
                "verify",
                "verification",
                "password",
                "credential",
                "account",
                "secure",
                "wallet",
                "payment",
                "update"
            ];

            const matchedWords = suspiciousWords.filter(word =>
                pathname.includes(word)
            );

            if (matchedWords.length > 0) {

                add(
                    "SENSITIVE_PATH",
                    "Sensitive action keywords",
                    "The URL path contains: " +
                    matchedWords.join(", ") +
                    ". These terms may occur on legitimate websites " +
                    "too, so they require contextual verification.",
                    "warning",
                    10
                );

            }


            // -------------------------------------------------
            // 5. Excessive subdomains
            // -------------------------------------------------

            const labels = hostname.split(".");

            if (
                labels.length >= 5 &&
                !parsed.hasIPAddress
            ) {

                add(
                    "MANY_SUBDOMAINS",
                    "Unusually long hostname",
                    "The hostname contains several subdomain levels. " +
                    "Check the actual registered domain carefully.",
                    "warning",
                    10
                );

            }


            // -------------------------------------------------
            // 6. Embedded user information
            // -------------------------------------------------

            if (parsed.usernamePresent || parsed.passwordPresent) {

                add(
                    "USERINFO",
                    "Embedded URL credentials",
                    "The URL contains a username or password field " +
                    "before the hostname. This can be used to make " +
                    "a misleading URL.",
                    "danger",
                    30
                );

            }


            // -------------------------------------------------
            // 7. Non-standard port
            // -------------------------------------------------

            if (
                parsed.port !== "Default" &&
                !["80", "443"].includes(parsed.port)
            ) {

                add(
                    "CUSTOM_PORT",
                    "Non-standard network port",
                    "The URL uses port " + parsed.port +
                    " instead of the usual HTTP or HTTPS port.",
                    "warning",
                    10
                );

            }


            // -------------------------------------------------
            // 8. Internationalized domain representation
            // -------------------------------------------------

            if (
                normalized &&
                normalized.indicators.some(item =>
                    item.code === "IDN_DOMAIN"
                )
            ) {

                add(
                    "IDN_DOMAIN",
                    "Internationalized domain detected",
                    "The hostname uses an ASCII-compatible internationalized " +
                    "domain representation. Inspect its Unicode form " +
                    "to rule out visually similar characters.",
                    "warning",
                    20
                );

            }


            // -------------------------------------------------
            // 9. Encoded URL characters
            // -------------------------------------------------

            if (
                normalized &&
                normalized.indicators.some(item =>
                    item.code === "PERCENT_ENCODING"
                )
            ) {

                add(
                    "ENCODED_URL",
                    "Encoded URL characters",
                    "The URL contains percent-encoded characters. " +
                    "Encoding can be legitimate, but may conceal " +
                    "parts of a URL.",
                    "info",
                    5
                );

            }


            // -------------------------------------------------
            // 10. Excessively long URL
            // -------------------------------------------------

            if (parsed.original.length > 200) {

                add(
                    "LONG_URL",
                    "Unusually long URL",
                    "The URL is longer than 200 characters. " +
                    "Long URLs may be legitimate but are harder to inspect.",
                    "info",
                    5
                );

            }


            // -------------------------------------------------
            // Return findings
            // -------------------------------------------------

            return {
                findings: findings,
                count: findings.length
            };

        }

    };

    global.CipherOS.QRInspector.ThreatDetector =
        ThreatDetector;

})(window);
