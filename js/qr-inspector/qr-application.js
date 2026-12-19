
/* =========================================================
   CIPHER OS — QR INSPECTOR APPLICATION
   File: js/qr-inspector/qr-application.js
   Page: 16 — Practical QR Inspector

   Responsibilities:
   1. Handle QR image uploads.
   2. Display uploaded image previews.
   3. Decode actual QR images using QRDecoder.
   4. Classify extracted content.
   5. Parse and normalize URLs.
   6. Detect suspicious indicators.
   7. Calculate risk scores.
   8. Display explainable inspection results.
   9. Generate downloadable inspection reports.

   Dependencies:
   - qr-decoder.js
   - content-classifier.js
   - url-parser.js
   - url-normalizer.js
   - threat-detector.js
   - risk-engine.js

   This controller is independent of qr-ui.js.
========================================================= */

(function (global) {

    "use strict";


    // =====================================================
    // 01. MODULE INITIALIZATION
    // =====================================================

    global.CipherOS = global.CipherOS || {};

    global.CipherOS.QRInspector =
        global.CipherOS.QRInspector || {};

    const QR = global.CipherOS.QRInspector;


    const Application = {

        // Current uploaded file.
        selectedFile: null,

        // Temporary preview URL.
        previewURL: null,

        // Latest inspection result.
        result: null,

        // Prevent duplicate initialization.
        initialized: false,

        // Cached HTML elements.
        elements: {},


        // =================================================
        // 02. INITIALIZATION
        // =================================================

        init() {

            if (this.initialized) return;

            const root = document.getElementById(
                "desktop-workspace"
            );

            if (
                !root ||
                !root.querySelector(".qr-app-shell")
            ) {
                return;
            }

            this.initialized = true;

            this.cacheElements();

            this.bindEvents();

            this.resetInterface();

            console.log(
                "[CIPHER OS] QR Inspector Application initialized."
            );

        },


        // =================================================
        // 03. CACHE HTML ELEMENTS
        // =================================================

        cacheElements() {

            const ids = [

                "qrapp-file-input",
                "qrapp-dropzone",

                "qrapp-preview",
                "qrapp-preview-image",

                "qrapp-file-name",
                "qrapp-file-size",

                "qrapp-remove-image",
                "qrapp-decode-button",

                "qrapp-upload-status",

                "qrapp-payload",
                "qrapp-payload-length",
                "qrapp-content-type",
                "qrapp-copy-payload",

                "qrapp-url-status",
                "qrapp-protocol",
                "qrapp-hostname",
                "qrapp-domain",
                "qrapp-port",
                "qrapp-path",

                "qrapp-normalized-container",
                "qrapp-normalized-url",

                "qrapp-score-circle",
                "qrapp-risk-score",
                "qrapp-risk-label",
                "qrapp-risk-fill",
                "qrapp-risk-description",
                "qrapp-risk-status",

                "qrapp-findings",
                "qrapp-finding-count",

                "qrapp-recommendation-panel",
                "qrapp-recommendation",

                "qrapp-reset",
                "qrapp-download-report",

                "qrapp-live-status"

            ];

            ids.forEach(id => {

                this.elements[id] =
                    document.getElementById(id);

            });

        },


        // =================================================
        // 04. EVENT LISTENERS
        // =================================================

        bindEvents() {

            const el = this.elements;

            // Select image.
            el["qrapp-file-input"].addEventListener(
                "change",
                event => this.handleFileSelection(event)
            );


            // Drag and drop.
            const dropzone = el["qrapp-dropzone"];

            dropzone.addEventListener(
                "dragover",
                event => {

                    event.preventDefault();

                    dropzone.classList.add("drag-active");

                }
            );

            dropzone.addEventListener(
                "dragleave",
                () => {

                    dropzone.classList.remove("drag-active");

                }
            );

            dropzone.addEventListener(
                "drop",
                event => {

                    event.preventDefault();

                    dropzone.classList.remove("drag-active");

                    const file =
                        event.dataTransfer.files[0];

                    if (file) {
                        this.selectFile(file);
                    }

                }
            );


            // Keyboard accessibility.
            dropzone.addEventListener(
                "keydown",
                event => {

                    if (
                        event.key === "Enter" ||
                        event.key === " "
                    ) {

                        event.preventDefault();

                        el["qrapp-file-input"].click();

                    }

                }
            );


            // Decode image.
            el["qrapp-decode-button"].addEventListener(
                "click",
                () => this.decodeAndInspect()
            );


            // Remove selected image.
            el["qrapp-remove-image"].addEventListener(
                "click",
                () => this.removeImage()
            );


            // Copy decoded payload.
            el["qrapp-copy-payload"].addEventListener(
                "click",
                () => this.copyPayload()
            );


            // Reset interface.
            el["qrapp-reset"].addEventListener(
                "click",
                () => this.resetInterface()
            );


            // Download report.
            el["qrapp-download-report"].addEventListener(
                "click",
                () => this.downloadReport()
            );

        },


        // =================================================
        // 05. FILE SELECTION
        // =================================================

        handleFileSelection(event) {

            const file = event.target.files[0];

            if (!file) return;

            this.selectFile(file);

            // Permit selecting the same file again.
            event.target.value = "";

        },


        /**
         * Validate and prepare the selected image.
         */
        selectFile(file) {

            try {

                if (!(file instanceof File)) {
                    throw new Error("Invalid file selected.");
                }

                const allowedTypes = [
                    "image/png",
                    "image/jpeg",
                    "image/webp"
                ];

                if (!allowedTypes.includes(file.type)) {

                    throw new Error(
                        "Unsupported image format. Use PNG, JPG or WEBP."
                    );

                }

                if (file.size === 0) {
                    throw new Error("The selected image is empty.");
                }

                // 15 MB upload limit.
                if (file.size > 15 * 1024 * 1024) {

                    throw new Error(
                        "Image exceeds the 15 MB upload limit."
                    );

                }

                // Release previous preview.
                this.releasePreviewURL();

                this.selectedFile = file;

                // Create a local preview URL.
                this.previewURL =
                    URL.createObjectURL(file);

                const el = this.elements;

                el["qrapp-preview-image"].src =
                    this.previewURL;

                el["qrapp-file-name"].textContent =
                    file.name;

                el["qrapp-file-size"].textContent =
                    this.formatFileSize(file.size);

                el["qrapp-preview"].hidden = false;

                el["qrapp-decode-button"].disabled = false;

                this.setUploadStatus(
                    "IMAGE READY FOR DECODING.",
                    "success"
                );

                this.clearPreviousResults();

                this.showMessage(
                    "QR image successfully loaded."
                );

            } catch (error) {

                this.setUploadStatus(
                    error.message,
                    "error"
                );

                this.showMessage(error.message);

            }

        },


        // =================================================
        // 06. DECODE QR IMAGE
        // =================================================

        async decodeAndInspect() {

            if (!this.selectedFile) {

                this.showMessage(
                    "Please select a QR image first."
                );

                return;

            }

            const button =
                this.elements["qrapp-decode-button"];

            button.disabled = true;

            button.textContent = "DECODING QR CODE...";

            this.setUploadStatus(
                "READING IMAGE AND EXTRACTING PAYLOAD...",
                "processing"
            );

            try {

                // Confirm the decoder is available.
                if (
                    !QR.QRDecoder ||
                    typeof QR.QRDecoder.decodeImage !== "function"
                ) {

                    throw new Error(
                        "QR decoder module is unavailable."
                    );

                }

                // Actual image decoding.
                const decoded =
                    await QR.QRDecoder.decodeImage(
                        this.selectedFile
                    );

                if (!decoded || !decoded.payload) {

                    throw new Error(
                        "QR decoding returned an empty payload."
                    );

                }

                this.setUploadStatus(
                    "QR CODE SUCCESSFULLY DECODED.",
                    "success"
                );

                // Analyze the extracted content.
                this.inspectPayload(decoded.payload);

                this.showMessage(
                    "QR code decoded and inspected successfully."
                );

            } catch (error) {

                console.error(
                    "[QR APPLICATION] Decoding error:",
                    error
                );

                this.setUploadStatus(
                    error.message,
                    "error"
                );

                this.showMessage(error.message);

            } finally {

                button.disabled = !this.selectedFile;

                button.innerHTML =
                    "<span>▦</span> DECODE & INSPECT";

            }

        },


        // =================================================
        // 07. MAIN INSPECTION PIPELINE
        // =================================================

        inspectPayload(payload) {

            try {

                // Verify all required engines.
                const requiredModules = [
                    "ContentClassifier",
                    "URLParser",
                    "URLNormalizer",
                    "ThreatDetector",
                    "RiskEngine"
                ];

                requiredModules.forEach(name => {

                    if (!QR[name]) {

                        throw new Error(
                            "Required module unavailable: " + name
                        );

                    }

                });


                // -----------------------------------------
                // STAGE 01: CONTENT CLASSIFICATION
                // -----------------------------------------

                const classification =
                    QR.ContentClassifier.classify(payload);


                // -----------------------------------------
                // STAGE 02: URL PARSING
                // -----------------------------------------

                let parsed = {
                    valid: false,
                    reason: "URL parsing is not applicable."
                };

                if (classification.type === "URL") {

                    parsed = QR.URLParser.parse(payload);

                }


                // -----------------------------------------
                // STAGE 03: URL NORMALIZATION
                // -----------------------------------------

                let normalized = {
                    valid: false,
                    reason: "Normalization is not applicable.",
                    indicators: []
                };

                if (parsed.valid) {

                    normalized =
                        QR.URLNormalizer.normalize(payload);

                }


                // -----------------------------------------
                // STAGE 04: THREAT DETECTION
                // -----------------------------------------

                let detection = {
                    findings: [],
                    count: 0
                };

                if (parsed.valid && normalized.valid) {

                    detection =
                        QR.ThreatDetector.analyze(
                            parsed,
                            normalized
                        );

                }


                // -----------------------------------------
                // STAGE 05: RISK ASSESSMENT
                // -----------------------------------------

                const risk =
                    QR.RiskEngine.assess(
                        detection.findings
                    );


                // -----------------------------------------
                // STAGE 06: RECOMMENDATION
                // -----------------------------------------

                let recommendation =
                    risk.recommendation;

                if (classification.type !== "URL") {

                    recommendation =
                        "This QR code contains " +
                        classification.description.toLowerCase() +
                        ". URL-specific threat analysis was not applicable. " +
                        "Review the extracted content before taking any action.";

                }


                // -----------------------------------------
                // PRESERVE INSPECTION RESULT
                // -----------------------------------------

                this.result = {

                    timestamp: new Date().toISOString(),

                    payload: payload,

                    classification: classification,

                    parsed: parsed,

                    normalized: normalized,

                    detection: detection,

                    risk: risk,

                    recommendation: recommendation

                };


                // -----------------------------------------
                // RENDER ALL RESULTS
                // -----------------------------------------

                this.renderPayload();

                this.renderURLAnalysis();

                this.renderRiskAssessment();

                this.renderFindings();

                this.renderRecommendation();

                this.elements[
                    "qrapp-download-report"
                ].disabled = false;

            } catch (error) {

                console.error(
                    "[QR APPLICATION] Inspection error:",
                    error
                );

                this.setUploadStatus(
                    "INSPECTION ERROR: " + error.message,
                    "error"
                );

                this.showMessage(error.message);

            }

        },


        // =================================================
        // 08. RENDER DECODED PAYLOAD
        // =================================================

        renderPayload() {

            const result = this.result;

            const el = this.elements;

            // textContent prevents HTML execution.
            el["qrapp-payload"].textContent =
                result.payload;

            el["qrapp-payload-length"].textContent =
                result.payload.length + " CHARACTERS";

            el["qrapp-content-type"].textContent =
                result.classification.type;

            el["qrapp-copy-payload"].disabled = false;

        },


        // =================================================
        // 09. RENDER URL INFORMATION
        // =================================================

        renderURLAnalysis() {

            const result = this.result;

            const el = this.elements;

            const parsed = result.parsed;

            if (!parsed.valid) {

                el["qrapp-url-status"].textContent =
                    "NOT APPLICABLE";

                [
                    "qrapp-protocol",
                    "qrapp-hostname",
                    "qrapp-domain",
                    "qrapp-port",
                    "qrapp-path"
                ].forEach(id => {

                    el[id].textContent = "--";

                });

                el["qrapp-normalized-container"].hidden = true;

                return;

            }

            el["qrapp-url-status"].textContent =
                "URL IDENTIFIED";

            el["qrapp-protocol"].textContent =
                parsed.protocol.toUpperCase();

            el["qrapp-hostname"].textContent =
                parsed.hostname;

            el["qrapp-domain"].textContent =
                parsed.domain;

            el["qrapp-port"].textContent =
                parsed.port;

            el["qrapp-path"].textContent =
                parsed.pathname;

            const normalized = result.normalized;

            if (normalized.valid) {

                el["qrapp-normalized-container"].hidden = false;

                el["qrapp-normalized-url"].textContent =
                    normalized.normalized;

            } else {

                el["qrapp-normalized-container"].hidden = true;

            }

        },


        // =================================================
        // 10. RENDER RISK ASSESSMENT
        // =================================================

        renderRiskAssessment() {

            const risk = this.result.risk;

            const el = this.elements;

            const level = risk.level;

            // Numeric score.
            el["qrapp-risk-score"].textContent =
                risk.score;

            // Severity classification.
            el["qrapp-risk-label"].textContent =
                risk.label;

            el["qrapp-risk-status"].textContent =
                risk.label;

            // Set severity attributes for CSS.
            el["qrapp-score-circle"].dataset.level =
                level;

            el["qrapp-risk-label"].dataset.level =
                level;

            // Risk progress bar.
            el["qrapp-risk-fill"].style.width =
                risk.score + "%";

            const colors = {

                low: "#35d99a",

                moderate: "#e6b64f",

                high: "#ff8b4b",

                critical: "#ff5268"

            };

            el["qrapp-risk-fill"].style.background =
                colors[level] || "#00d9ff";

            el["qrapp-risk-description"].textContent =
                risk.findingsCount +
                " suspicious indicator(s) contributed to this score.";

        },


        // =================================================
        // 11. RENDER DETECTED FINDINGS
        // =================================================

        renderFindings() {

            const findings =
                this.result.detection.findings;

            const container =
                this.elements["qrapp-findings"];

            container.replaceChildren();

            this.elements[
                "qrapp-finding-count"
            ].textContent =
                findings.length + " FOUND";


            // No findings.
            if (findings.length === 0) {

                const empty =
                    document.createElement("div");

                empty.className =
                    "qr-app-empty-findings";

                const icon =
                    document.createElement("span");

                icon.textContent = "✓";

                const message =
                    document.createElement("p");

                message.textContent =
                    "No suspicious URL indicators were identified.";

                empty.append(icon, message);

                container.appendChild(empty);

                return;

            }


            // Render each finding safely.
            findings.forEach(finding => {

                const item =
                    document.createElement("article");

                item.className = "qr-app-finding";

                item.dataset.severity =
                    finding.severity || "warning";


                const indicator =
                    document.createElement("div");

                indicator.className =
                    "qr-app-finding-indicator";


                const content =
                    document.createElement("div");

                content.className =
                    "qr-app-finding-content";


                const heading =
                    document.createElement("div");

                heading.className =
                    "qr-app-finding-heading";


                const title =
                    document.createElement("strong");

                title.textContent =
                    finding.title;


                const severity =
                    document.createElement("span");

                severity.textContent =
                    String(finding.severity || "WARNING").toUpperCase();


                const description =
                    document.createElement("p");

                description.textContent =
                    finding.description;


                heading.append(title, severity);

                content.append(heading, description);

                item.append(indicator, content);

                container.appendChild(item);

            });

        },


        // =================================================
        // 12. RENDER RECOMMENDATION
        // =================================================

        renderRecommendation() {

            const result = this.result;

            const panel =
                this.elements["qrapp-recommendation-panel"];

            panel.dataset.level =
                result.risk.level;

            this.elements[
                "qrapp-recommendation"
            ].textContent =
                result.recommendation;

        },


        // =================================================
        // 13. COPY PAYLOAD
        // =================================================

        async copyPayload() {

            if (!this.result) return;

            try {

                await navigator.clipboard.writeText(
                    this.result.payload
                );

                this.showMessage(
                    "Decoded payload copied to clipboard."
                );

            } catch (error) {

                this.showMessage(
                    "Clipboard access unavailable in this browser."
                );

            }

        },


        // =================================================
        // 14. GENERATE INSPECTION REPORT
        // =================================================

        downloadReport() {

            if (!this.result) return;

            const result = this.result;

            // Prepare a readable report.
            const report = {

                application: "CIPHER OS — QR Inspector",

                reportType: "QR Security Inspection",

                timestamp: result.timestamp,

                extractedPayload: result.payload,

                contentClassification: result.classification,

                urlAnalysis: {

                    parsed: result.parsed,

                    normalized: result.normalized

                },

                threatDetection: {

                    count: result.detection.count,

                    findings: result.detection.findings

                },

                riskAssessment: result.risk,

                recommendation: result.recommendation,

                disclaimer:
                    "This report contains heuristic analysis only. " +
                    "It does not guarantee that a QR code or destination " +
                    "is safe or malicious."

            };


            const blob = new Blob(
                [JSON.stringify(report, null, 4)],
                {
                    type: "application/json;charset=utf-8"
                }
            );


            // Download using a temporary object URL.
            const url = URL.createObjectURL(blob);

            const anchor =
                document.createElement("a");

            anchor.href = url;

            anchor.download =
                "CIPHER-OS-QR-Report-" +
                new Date().toISOString().replace(/[:.]/g, "-") +
                ".json";

            document.body.appendChild(anchor);

            anchor.click();

            anchor.remove();

            setTimeout(() => {

                URL.revokeObjectURL(url);

            }, 1000);


            this.showMessage(
                "Inspection report downloaded successfully."
            );

        },


        // =================================================
        // 15. RESET APPLICATION
        // =================================================

        resetInterface() {

            this.result = null;

            this.selectedFile = null;

            this.releasePreviewURL();

            const el = this.elements;

            el["qrapp-file-input"].value = "";

            el["qrapp-preview-image"].removeAttribute("src");

            el["qrapp-preview"].hidden = true;

            el["qrapp-decode-button"].disabled = true;

            el["qrapp-decode-button"].innerHTML =
                "<span>▦</span> DECODE & INSPECT";

            this.setUploadStatus(
                "WAITING FOR QR IMAGE",
                "normal"
            );

            this.clearPreviousResults();

            this.showMessage(
                "QR Inspector has been reset."
            );

        },


        // =================================================
        // 16. CLEAR PREVIOUS RESULTS
        // =================================================

        clearPreviousResults() {

            const el = this.elements;

            this.result = null;

            el["qrapp-payload"].textContent =
                "QR payload will appear here after decoding.";

            el["qrapp-payload-length"].textContent =
                "0 CHARACTERS";

            el["qrapp-content-type"].textContent =
                "NOT AVAILABLE";

            el["qrapp-copy-payload"].disabled = true;


            el["qrapp-url-status"].textContent =
                "NOT APPLICABLE";

            [
                "qrapp-protocol",
                "qrapp-hostname",
                "qrapp-domain",
                "qrapp-port",
                "qrapp-path"
            ].forEach(id => {

                el[id].textContent = "--";

            });


            el["qrapp-normalized-container"].hidden = true;


            el["qrapp-risk-score"].textContent = "--";

            el["qrapp-risk-label"].textContent =
                "NOT ANALYZED";

            el["qrapp-risk-status"].textContent =
                "PENDING";

            el["qrapp-risk-label"].removeAttribute("data-level");

            el["qrapp-score-circle"].removeAttribute("data-level");

            el["qrapp-risk-fill"].style.width = "0%";

            el["qrapp-risk-fill"].style.background = "";

            el["qrapp-risk-description"].textContent =
                "Upload and inspect a QR code to generate a risk assessment.";


            el["qrapp-findings"].replaceChildren();

            const empty =
                document.createElement("div");

            empty.className =
                "qr-app-empty-findings";

            const icon =
                document.createElement("span");

            icon.textContent = "⌕";

            const message =
                document.createElement("p");

            message.textContent =
                "No inspection performed yet.";

            empty.append(icon, message);

            el["qrapp-findings"].appendChild(empty);

            el["qrapp-finding-count"].textContent =
                "0 FOUND";


            el["qrapp-recommendation-panel"].removeAttribute(
                "data-level"
            );

            el["qrapp-recommendation"].textContent =
                "Run a QR inspection to receive a security recommendation.";


            el["qrapp-download-report"].disabled = true;

        },


        // =================================================
        // 17. REMOVE IMAGE
        // =================================================

        removeImage() {

            this.selectedFile = null;

            this.releasePreviewURL();

            this.elements["qrapp-file-input"].value = "";

            this.elements["qrapp-preview-image"].removeAttribute(
                "src"
            );

            this.elements["qrapp-preview"].hidden = true;

            this.elements["qrapp-decode-button"].disabled = true;

            this.clearPreviousResults();

            this.setUploadStatus(
                "IMAGE REMOVED. WAITING FOR NEW INPUT.",
                "normal"
            );

        },


        // =================================================
        // 18. RELEASE PREVIEW URL
        // =================================================

        releasePreviewURL() {

            if (this.previewURL) {

                URL.revokeObjectURL(this.previewURL);

                this.previewURL = null;

            }

        },


        // =================================================
        // 19. UI UTILITIES
        // =================================================

        setUploadStatus(message, state = "normal") {

            const element =
                this.elements["qrapp-upload-status"];

            element.textContent = message;

            element.dataset.state = state;

        },


        showMessage(message) {

            const element =
                this.elements["qrapp-live-status"];

            element.textContent = message;

            element.classList.add("visible");

            // Avoid using a shared timer or modifying
            // other application interfaces.
            clearTimeout(this.messageTimer);

            this.messageTimer = setTimeout(() => {

                element.classList.remove("visible");

            }, 2800);

        },


        formatFileSize(bytes) {

            if (bytes < 1024) {
                return bytes + " B";
            }

            if (bytes < 1024 * 1024) {

                return (
                    (bytes / 1024).toFixed(1) +
                    " KB"
                );

            }

            return (
                (bytes / (1024 * 1024)).toFixed(2) +
                " MB"
            );

        }

    };


    // =====================================================
    // 20. PUBLIC MODULE REGISTRATION
    // =====================================================

    QR.Application = Application;


    // =====================================================
    // 21. INITIALIZATION
    // =====================================================

    function initializeQRApplication() {

        Application.init();

    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initializeQRApplication,
            { once: true }
        );

    } else {

        initializeQRApplication();

    }


    // Release preview resources when leaving the page.
    global.addEventListener("pagehide", () => {

        Application.releasePreviewURL();

    });


})(window);
