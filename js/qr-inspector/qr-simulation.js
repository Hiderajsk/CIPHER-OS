
// =========================================================
// CIPHER OS — QR SIMULATION ENGINE
// File: js/qr-inspector/qr-simulation.js
//
// Responsibilities:
// 1. Manage QR inspection scenarios.
// 2. Execute the seven processing stages.
// 3. Connect decoder, classifier, parser and analyzers.
// 4. Preserve intermediate processing results.
// 5. Supply explanations to the user interface.
// =========================================================

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};
    global.CipherOS.QRInspector =
        global.CipherOS.QRInspector || {};

    const QR = global.CipherOS.QRInspector;

    const scenarios = {

        safe: {
            name: "Normal Website",
            description:
                "A conventional HTTPS website with no obvious " +
                "suspicious URL indicators.",
            payload: "https://example.com/",
            expected: "LOW"
        },

        suspicious: {
            name: "Suspicious URL",
            description:
                "A shortened URL containing a potentially sensitive " +
                "destination path.",
            payload: "https://bit.ly/verify-account",
            expected: "MODERATE"
        },

        phishing: {
            name: "Phishing Pattern",
            description:
                "An HTTP URL with embedded user information, " +
                "an IP address and sensitive path keywords.",
            payload:
                "http://trusted.example@192.0.2.10/login/verify",
            expected: "CRITICAL"
        },

        text: {
            name: "Plain Text",
            description:
                "A QR code containing ordinary text instead of a URL.",
            payload: "Welcome to CIPHER OS. Learn cybersecurity.",
            expected: "NOT APPLICABLE"
        },

        email: {
            name: "Email Payload",
            description:
                "A QR code containing an email action.",
            payload:
                "mailto:security@example.com?subject=Security%20Report",
            expected: "NOT APPLICABLE"
        }

    };


    const explanations = [

        {
            name: "QR CODE DECODING",
            category: "STAGE 01 // EXTRACTION",

            title: "Extracting Encoded Information",

            description:
                "A QR reader detects the QR code structure and " +
                "extracts the information stored inside its data modules.",

            detail:
                "The QR decoding stage produces a text payload. " +
                "In the practical image-upload mode, the browser's " +
                "BarcodeDetector API performs actual image decoding. " +
                "In preset scenarios, the payload is supplied as " +
                "educational demonstration data."
        },

        {
            name: "CONTENT CLASSIFICATION",
            category: "STAGE 02 // IDENTIFICATION",

            title: "Identifying Content Type",

            description:
                "The extracted content is examined to determine " +
                "whether it represents a URL, email, telephone number, " +
                "Wi-Fi configuration or plain text.",

            detail:
                "Classification determines which analysis operations " +
                "should be performed next. URL-specific inspection " +
                "is only applied to supported HTTP and HTTPS links."
        },

        {
            name: "URL PARSING",
            category: "STAGE 03 // STRUCTURE ANALYSIS",

            title: "Breaking Down the URL",

            description:
                "The URL is divided into its individual components, " +
                "including protocol, hostname, path and query parameters.",

            detail:
                "The browser URL parser provides structured information " +
                "without opening or navigating to the destination."
        },

        {
            name: "URL NORMALIZATION",
            category: "STAGE 04 // STANDARDIZATION",

            title: "Standardizing the URL",

            description:
                "The URL is standardized to make its components " +
                "easier to inspect and compare.",

            detail:
                "Normalization can identify encoded characters and " +
                "internationalized domain representations. It does " +
                "not establish domain ownership or website legitimacy."
        },

        {
            name: "THREAT DETECTION",
            category: "STAGE 05 // INDICATOR ANALYSIS",

            title: "Searching for Suspicious Indicators",

            description:
                "The system examines the extracted URL for patterns " +
                "that may require additional security verification.",

            detail:
                "Indicators include insecure HTTP, IP-based hosts, " +
                "URL shorteners, suspicious paths and embedded " +
                "credentials. Individual indicators are not proof " +
                "of malicious activity."
        },

        {
            name: "RISK ASSESSMENT",
            category: "STAGE 06 // SCORING",

            title: "Calculating the Risk Score",

            description:
                "Each detected indicator contributes a predefined " +
                "weight to the overall heuristic risk score.",

            detail:
                "The combined score is limited to a range of 0–100. " +
                "The resulting level is Low, Moderate, High or Critical. " +
                "It is not a probability of infection or fraud."
        },

        {
            name: "INSPECTION REPORT",
            category: "STAGE 07 // FINAL OUTPUT",

            title: "Generating the Final Report",

            description:
                "The inspection results are combined into a readable " +
                "report containing the content type, domain information, " +
                "detected indicators and recommendation.",

            detail:
                "The report helps users understand why certain " +
                "characteristics require attention. A low score " +
                "does not guarantee safety."
        }

    ];


    const Simulation = {

        scenarios: scenarios,

        explanations: explanations,

        currentResult: null,

        /**
         * Run the complete QR inspection pipeline.
         *
         * @param {string} payload
         * @param {string} source
         */
        run(payload, source = "simulation") {

            // STAGE 01: DECODING
            const decoded = QR.QRDecoder.decodeDemo(payload);

            decoded.source = source;


            // STAGE 02: CLASSIFICATION
            const classification =
                QR.ContentClassifier.classify(decoded.payload);


            // STAGE 03: URL PARSING
            let parsed = {
                valid: false,
                reason: "URL parsing is not applicable."
            };

            if (classification.type === "URL") {
                parsed = QR.URLParser.parse(decoded.payload);
            }


            // STAGE 04: NORMALIZATION
            let normalized = {
                valid: false,
                reason: "URL normalization is not applicable.",
                indicators: []
            };

            if (parsed.valid) {
                normalized =
                    QR.URLNormalizer.normalize(decoded.payload);
            }


            // STAGE 05: THREAT DETECTION
            let detection = {
                findings: [],
                count: 0
            };

            if (parsed.valid && normalized.valid) {
                detection = QR.ThreatDetector.analyze(
                    parsed,
                    normalized
                );
            }


            // STAGE 06: RISK ASSESSMENT
            const risk = QR.RiskEngine.assess(
                detection.findings
            );


            // STAGE 07: FINAL REPORT
            const report = this.createReport(
                decoded,
                classification,
                parsed,
                normalized,
                detection,
                risk
            );


            // Preserve all intermediate results.
            this.currentResult = {

                decoded: decoded,

                classification: classification,

                parsed: parsed,

                normalized: normalized,

                detection: detection,

                risk: risk,

                report: report

            };

            return this.currentResult;

        },


        /**
         * Generate the final inspection report.
         */
        createReport(
            decoded,
            classification,
            parsed,
            normalized,
            detection,
            risk
        ) {

            let recommendation = risk.recommendation;

            if (classification.type !== "URL") {

                recommendation =
                    "This QR code contains " +
                    classification.description.toLowerCase() +
                    ". URL-specific threat analysis was not applicable. " +
                    "Review the content before taking any action.";

            }

            return {

                timestamp: new Date().toISOString(),

                source: decoded.source,

                payload: decoded.payload,

                contentType: classification.type,

                parsedURL: parsed.valid ? parsed : null,

                normalizedURL:
                    normalized.valid
                        ? normalized.normalized
                        : null,

                findings: detection.findings,

                riskScore: risk.score,

                riskLevel:
                    classification.type === "URL"
                        ? risk.label
                        : "NOT APPLICABLE",

                recommendation: recommendation

            };

        },


        /**
         * Return a selected preset scenario.
         */
        getScenario(id) {

            return scenarios[id] || null;

        },

        /**
         * Return the most recent result.
         */
        getResult() {

            return this.currentResult;

        },

        /**
         * Clear stored simulation result.
         */
        reset() {

            this.currentResult = null;

        }

    };


    global.CipherOS.QRInspector.Simulation = Simulation;

})(window);
