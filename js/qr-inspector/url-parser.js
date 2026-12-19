
// =========================================================
// CIPHER OS — URL PARSER
// File: js/qr-inspector/url-parser.js
//
// Responsibilities:
// 1. Parse URLs safely.
// 2. Extract URL components.
// 3. Identify IP-based hosts.
// 4. Extract hostname and domain information.
// =========================================================

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};
    global.CipherOS.QRInspector =
        global.CipherOS.QRInspector || {};

    const URLParser = {

        /**
         * Parse a URL without navigating to it.
         */
        parse(input) {

            try {

                const url = new URL(input);

                if (!["http:", "https:"].includes(url.protocol)) {
                    return {
                        valid: false,
                        reason: "Unsupported web protocol."
                    };
                }

                const hostname = url.hostname.toLowerCase();

                return {
                    valid: true,

                    original: input,

                    protocol: url.protocol.replace(":", ""),

                    hostname: hostname,

                    domain: this.getDomain(hostname),

                    port: url.port || "Default",

                    pathname: url.pathname,

                    query: url.search,

                    fragment: url.hash,

                    usernamePresent: Boolean(url.username),

                    passwordPresent: Boolean(url.password),

                    hasIPAddress: this.isIPAddress(hostname),

                    isLocalhost: this.isLocalhost(hostname),

                    queryParameters: Array.from(
                        url.searchParams.entries()
                    )

                };

            } catch (error) {

                return {
                    valid: false,
                    reason: "The supplied value is not a valid URL."
                };

            }
        },

        /**
         * Detect IPv4 and basic IPv6 literals.
         */
        isIPAddress(hostname) {

            const ipv4 =
                /^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname);

            const ipv6 =
                hostname.includes(":");

            return ipv4 || ipv6;
        },

        /**
         * Identify local development hosts.
         */
        isLocalhost(hostname) {

            return (
                hostname === "localhost" ||
                hostname.endsWith(".localhost") ||
                hostname === "127.0.0.1" ||
                hostname === "::1"
            );
        },

        /**
         * Return the hostname as a basic domain representation.
         *
         * This deliberately avoids guessing public suffix boundaries.
         * A production implementation should use a Public Suffix List.
         */
        getDomain(hostname) {

            if (this.isIPAddress(hostname) || this.isLocalhost(hostname)) {
                return hostname;
            }

            return hostname;
        }

    };

    global.CipherOS.QRInspector.URLParser = URLParser;

})(window);
