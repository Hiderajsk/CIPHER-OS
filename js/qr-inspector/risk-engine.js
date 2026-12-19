
// =========================================================
// CIPHER OS — RISK ENGINE
// File: js/qr-inspector/risk-engine.js
//
// Responsibilities:
// 1. Calculate a risk score.
// 2. Classify the risk level.
// 3. Generate a recommendation.
// 4. Explain the factors contributing to the score.
// =========================================================

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};
    global.CipherOS.QRInspector =
        global.CipherOS.QRInspector || {};

    const RiskEngine = {

        /**
         * Calculate the overall risk assessment.
         */
        assess(findings) {

            const items = Array.isArray(findings)
                ? findings
                : [];

            // Add indicator weights.
            const rawScore = items.reduce(
                (total, item) => total + item.weight,
                0
            );

            // Keep score within 0–100.
            const score = Math.min(100, rawScore);

            let level;
            let recommendation;

            if (score < 20) {

                level = "low";

                recommendation =
                    "No major suspicious indicators were identified " +
                    "by this heuristic inspection. This does not " +
                    "guarantee that the destination is safe. " +
                    "Verify the website independently before visiting.";

            } else if (score < 50) {

                level = "moderate";

                recommendation =
                    "Some characteristics require attention. " +
                    "Verify the domain and destination independently. " +
                    "Avoid entering sensitive information until " +
                    "the website has been verified.";

            } else if (score < 75) {

                level = "high";

                recommendation =
                    "Multiple suspicious characteristics were detected. " +
                    "Do not proceed without independent verification. " +
                    "Avoid entering passwords, financial details, " +
                    "or other sensitive information.";

            } else {

                level = "critical";

                recommendation =
                    "The URL contains several high-risk indicators. " +
                    "Do not open it or provide sensitive information. " +
                    "Treat the destination as potentially dangerous " +
                    "until it has been independently verified.";

            }

            return {

                score: score,

                level: level,

                label: level.toUpperCase(),

                findingsCount: items.length,

                recommendation: recommendation,

                factors: items.map(item => ({
                    code: item.code,
                    weight: item.weight
                }))

            };

        }

    };

    global.CipherOS.QRInspector.RiskEngine = RiskEngine;

})(window);
