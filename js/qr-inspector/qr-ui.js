
// =========================================================
// CIPHER OS — QR INSPECTOR USER INTERFACE
// File: js/qr-inspector/qr-ui.js
//
// Responsibilities:
// 1. Connect HTML elements with the simulation engine.
// 2. Control step-by-step playback.
// 3. Display processing terminal messages.
// 4. Display decoded payload and analysis results.
// 5. Handle user-selected QR image uploads.
// 6. Manage UI state without modifying global desktop logic.
// =========================================================

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};
    global.CipherOS.QRInspector =
        global.CipherOS.QRInspector || {};

    const QR = global.CipherOS.QRInspector;

    const UI = {

        currentStep: -1,

        result: null,

        timer: null,

        playing: false,

        initialized: false,

        elements: {},


        // -------------------------------------------------
        // INITIALIZATION
        // -------------------------------------------------

        init() {

            if (this.initialized) return;

            const root = document.getElementById(
                "desktop-workspace"
            );

            if (!root || !root.querySelector(".qrsim-shell")) {
                return;
            }

            this.initialized = true;

            this.cacheElements();

            this.bindEvents();

            this.updateScenarioDescription();

            this.updatePlaybackControls();

            console.log(
                "[CIPHER OS] QR Inspector simulation initialized."
            );

        },


        // -------------------------------------------------
        // CACHE HTML ELEMENTS
        // -------------------------------------------------

        cacheElements() {

            const ids = [

                "qrsim-scenario",
                "qrsim-scenario-description",
                "qrsim-run",
                "qrsim-image-input",
                "qrsim-upload-status",

                "qrsim-engine-status",
                "qrsim-terminal",

                "qrsim-payload",
                "qrsim-payload-type",

                "qrsim-prev",
                "qrsim-play",
                "qrsim-next",
                "qrsim-reset",

                "qrsim-progress-fill",
                "qrsim-step-label",
                "qrsim-step-name",

                "qrsim-explanation-number",
                "qrsim-explanation-category",
                "qrsim-explanation-title",
                "qrsim-explanation-text",
                "qrsim-explanation-detail",

                "qrsim-result-status",
                "qrsim-risk-score",
                "qrsim-risk-fill",
                "qrsim-risk-label",

                "qrsim-finding-count",
                "qrsim-findings",

                "qrsim-protocol",
                "qrsim-hostname",
                "qrsim-domain",
                "qrsim-content-type",
                "qrsim-upload-trigger",

                "qrsim-recommendation"

            ];

            ids.forEach(id => {

                this.elements[id] = document.getElementById(id);

            });

            this.elements.pipelineNodes =
                document.querySelectorAll(
                    ".qrsim-pipeline-node"
                );

        },


        // -------------------------------------------------
        // EVENT LISTENERS
        // -------------------------------------------------

        bindEvents() {

            const el = this.elements;

            el["qrsim-scenario"].addEventListener(
                "change",
                () => this.updateScenarioDescription()
            );

            el["qrsim-run"].addEventListener(
                "click",
                () => this.runSelectedScenario()
            );

            el["qrsim-image-input"].addEventListener(
                "change",
                event => this.handleImageUpload(event)
            );

            el["qrsim-prev"].addEventListener(
                "click",
                () => this.previousStep()
            );

            el["qrsim-next"].addEventListener(
                "click",
                () => this.nextStep()
            );

            el["qrsim-play"].addEventListener(
                "click",
                () => this.togglePlayback()
            );

            el["qrsim-reset"].addEventListener(
                "click",
                () => this.reset()
            );

            el["qrsim-upload-trigger"].addEventListener(
                "click",
                () => {
                    el["qrsim-image-input"].click();
                }
            );

        },


        // -------------------------------------------------
        // SCENARIO DESCRIPTION
        // -------------------------------------------------

        updateScenarioDescription() {

            const id = this.elements[
                "qrsim-scenario"
            ].value;

            const scenario = QR.Simulation.getScenario(id);

            if (!scenario) return;

            this.elements[
                "qrsim-scenario-description"
            ].textContent = scenario.description;

        },


        // -------------------------------------------------
        // START PRESET SCENARIO
        // -------------------------------------------------

        runSelectedScenario() {

            const id = this.elements[
                "qrsim-scenario"
            ].value;

            const scenario = QR.Simulation.getScenario(id);

            if (!scenario) {
                this.showError("Invalid simulation scenario.");
                return;
            }

            this.executeInspection(
                scenario.payload,
                "simulation"
            );

        },


        // -------------------------------------------------
        // UPLOAD AND DECODE IMAGE
        // -------------------------------------------------

        async handleImageUpload(event) {

            const file = event.target.files[0];

            if (!file) return;

            const status = this.elements[
                "qrsim-upload-status"
            ];

            status.textContent = "DECODING IMAGE...";

            try {

                const decoded = await QR.QRDecoder.decodeImage(file);

                status.textContent =
                    "QR CODE SUCCESSFULLY DECODED: " + file.name;

                this.executeInspection(
                    decoded.payload,
                    "image"
                );

            } catch (error) {

                status.textContent =
                    "ERROR: " + error.message;

                this.showError(error.message);

            } finally {

                // Allow the same file to be selected again.
                event.target.value = "";

            }

        },


        // -------------------------------------------------
        // EXECUTE FULL INSPECTION
        // -------------------------------------------------

        executeInspection(payload, source) {

            this.stopPlayback();

            try {

                this.result = QR.Simulation.run(
                    payload,
                    source
                );

                this.currentStep = 0;

                this.clearTerminal();

                this.log(
                    "[OK] QR payload received.",
                    "green"
                );

                this.elements[
                    "qrsim-engine-status"
                ].textContent = "PROCESSING";

                this.elements[
                    "qrsim-payload"
                ].textContent = payload;

                this.elements[
                    "qrsim-payload-type"
                ].textContent = "EXTRACTED";

                this.renderStep();

                this.updatePlaybackControls();

            } catch (error) {

                this.showError(error.message);

            }

        },


        // -------------------------------------------------
        // DISPLAY CURRENT PROCESSING STAGE
        // -------------------------------------------------

        renderStep() {

            if (!this.result) return;

            const step = this.currentStep;

            const explanation =
                QR.Simulation.explanations[step];

            const el = this.elements;

            if (!explanation) return;


            // Update pipeline.
            el.pipelineNodes.forEach((node, index) => {

                node.classList.toggle(
                    "active",
                    index === step
                );

                node.classList.toggle(
                    "completed",
                    index < step
                );

            });


            // Update explanation.
            el["qrsim-explanation-number"].textContent =
                String(step + 1).padStart(2, "0");

            el["qrsim-explanation-category"].textContent =
                explanation.category;

            el["qrsim-explanation-title"].textContent =
                explanation.title;

            el["qrsim-explanation-text"].textContent =
                explanation.description;

            el["qrsim-explanation-detail"].textContent =
                explanation.detail;


            // Update progress.
            const progress =
                ((step + 1) / QR.Simulation.explanations.length) * 100;

            el["qrsim-progress-fill"].style.width =
                progress + "%";

            el["qrsim-step-label"].textContent =
                "STEP " +
                String(step + 1).padStart(2, "0") +
                " / 07";

            el["qrsim-step-name"].textContent =
                explanation.name;


            // Update terminal.
            this.log(
                "[STAGE " + String(step + 1).padStart(2, "0") +
                "] " + explanation.name,
                "cyan"
            );

            this.log(
                "[INFO] " + this.getStageMessage(step),
                "normal"
            );


            // Display final results at the final stage.
            if (step === 6) {

                this.renderResults();

                el["qrsim-engine-status"].textContent = "COMPLETE";

                el["qrsim-result-status"].textContent =
                    "ANALYSIS COMPLETE";

            }

            this.updatePlaybackControls();

        },


        // -------------------------------------------------
        // TERMINAL STAGE MESSAGES
        // -------------------------------------------------

        getStageMessage(step) {

            const result = this.result;

            switch (step) {

                case 0:
                    return "Payload extraction successful.";

                case 1:
                    return "Content classified as " +
                        result.classification.type + ".";

                case 2:
                    return result.parsed.valid
                        ? "URL components extracted."
                        : "URL parsing not applicable.";

                case 3:
                    return result.normalized.valid
                        ? "URL normalization completed."
                        : "Normalization not applicable.";

                case 4:
                    return result.detection.count +
                        " suspicious indicator(s) detected.";

                case 5:
                    return "Risk score calculated: " +
                        result.risk.score + "/100.";

                case 6:
                    return "Final inspection report generated.";

                default:
                    return "Processing...";
            }

        },


        // -------------------------------------------------
        // TERMINAL UTILITIES
        // -------------------------------------------------

        clearTerminal() {

            const terminal = this.elements[
                "qrsim-terminal"
            ];

            terminal.replaceChildren();

        },


        log(message, type = "normal") {

            const terminal = this.elements[
                "qrsim-terminal"
            ];

            const line = document.createElement("p");

            const span = document.createElement("span");

            const classes = {
                green: "terminal-green",
                cyan: "terminal-cyan",
                warning: "terminal-warning",
                red: "terminal-red",
                normal: ""
            };

            span.className = classes[type] || "";
            span.textContent = message;

            line.appendChild(span);

            terminal.appendChild(line);

            // Keep the latest terminal messages visible.
            while (terminal.children.length > 30) {
                terminal.removeChild(terminal.firstChild);
            }

            terminal.scrollTop = terminal.scrollHeight;

        },


        // -------------------------------------------------
        // NEXT / PREVIOUS
        // -------------------------------------------------

        nextStep() {

            this.stopPlayback();

            if (
                !this.result ||
                this.currentStep >= 6
            ) return;

            this.currentStep++;

            this.renderStep();

        },


        previousStep() {

            this.stopPlayback();

            if (
                !this.result ||
                this.currentStep <= 0
            ) return;

            this.currentStep--;

            this.renderStep();

        },


        // -------------------------------------------------
        // PLAY / PAUSE
        // -------------------------------------------------

        togglePlayback() {

            if (!this.result) return;

            if (this.playing) {

                this.stopPlayback();

            } else {

                if (this.currentStep >= 6) {
                    this.currentStep = 0;
                    this.renderStep();
                }

                this.playing = true;

                this.elements[
                    "qrsim-play"
                ].textContent = "Ⅱ PAUSE";

                this.timer = global.setInterval(() => {

                    if (this.currentStep >= 6) {

                        this.stopPlayback();
                        return;

                    }

                    this.currentStep++;

                    this.renderStep();

                }, 1500);

            }

            this.updatePlaybackControls();

        },


        stopPlayback() {

            if (this.timer !== null) {

                global.clearInterval(this.timer);

                this.timer = null;

            }

            this.playing = false;

            if (this.elements["qrsim-play"]) {

                this.elements[
                    "qrsim-play"
                ].textContent = "▶ PLAY";

            }

        },


        // -------------------------------------------------
        // PLAYBACK CONTROL STATES
        // -------------------------------------------------

        updatePlaybackControls() {

            if (!this.elements["qrsim-next"]) return;

            const hasResult = Boolean(this.result);

            this.elements["qrsim-prev"].disabled =
                !hasResult || this.currentStep <= 0;

            this.elements["qrsim-next"].disabled =
                !hasResult || this.currentStep >= 6;

            this.elements["qrsim-play"].disabled =
                !hasResult;

        },


        // -------------------------------------------------
        // RENDER FINAL ANALYSIS
        // -------------------------------------------------

        renderResults() {

            if (!this.result) return;

            const result = this.result;

            const el = this.elements;

            const risk = result.risk;

            const report = result.report;


            // ---------------------------------------------
            // Risk score
            // ---------------------------------------------

            el["qrsim-risk-score"].textContent =
                risk.score;

            el["qrsim-risk-fill"].style.width =
                risk.score + "%";

            el["qrsim-risk-label"].textContent =
                report.riskLevel;


            // ---------------------------------------------
            // Risk color
            // ---------------------------------------------

            let color = "var(--status-success)";

            if (risk.level === "moderate") {
                color = "var(--status-warning)";
            }

            if (
                risk.level === "high" ||
                risk.level === "critical"
            ) {
                color = "#ff6478";
            }

            el["qrsim-risk-score"].style.color = color;

            el["qrsim-risk-fill"].style.background = color;

            el["qrsim-risk-label"].style.color = color;


            // ---------------------------------------------
            // Findings
            // ---------------------------------------------

            const findings = result.detection.findings;

            el["qrsim-finding-count"].textContent =
                findings.length + " FOUND";

            const container = el["qrsim-findings"];

            container.replaceChildren();

            if (!findings.length) {

                const empty = document.createElement("p");

                empty.className = "qrsim-empty";

                empty.textContent =
                    "No suspicious indicators were detected by the " +
                    "configured heuristic rules.";

                container.appendChild(empty);

            }

            findings.forEach(finding => {

                const item = document.createElement("div");

                item.className =
                    "qrsim-finding " +
                    (finding.severity === "danger"
                        ? "danger"
                        : finding.severity === "info"
                            ? ""
                            : "warning");

                const indicator = document.createElement("span");

                indicator.className =
                    "qrsim-finding-indicator";

                const content = document.createElement("div");

                const title = document.createElement("strong");

                title.textContent = finding.title;

                const description = document.createElement("p");

                description.textContent =
                    finding.description;

                content.append(title, description);

                item.append(indicator, content);

                container.appendChild(item);

            });


            // ---------------------------------------------
            // URL metadata
            // ---------------------------------------------

            const parsed = result.parsed;

            el["qrsim-protocol"].textContent =
                parsed.valid ? parsed.protocol.toUpperCase() : "--";

            el["qrsim-hostname"].textContent =
                parsed.valid ? parsed.hostname : "--";

            el["qrsim-domain"].textContent =
                parsed.valid ? parsed.domain : "--";

            el["qrsim-content-type"].textContent =
                result.classification.type;


            // ---------------------------------------------
            // Recommendation
            // ---------------------------------------------

            const recommendation =
                el["qrsim-recommendation"];

            recommendation.dataset.level =
                risk.level;

            recommendation.querySelector("p").textContent =
                report.recommendation;

        },


        // -------------------------------------------------
        // ERROR HANDLING
        // -------------------------------------------------

        showError(message) {

            this.stopPlayback();

            this.log(
                "[ERROR] " + message,
                "red"
            );

            this.elements[
                "qrsim-engine-status"
            ].textContent = "ERROR";

            if (
                global.CipherOS.Notifications &&
                typeof global.CipherOS.Notifications.notify === "function"
            ) {

                global.CipherOS.Notifications.notify(
                    "QR INSPECTOR ERROR",
                    message,
                    "error"
                );

            }

        },


        // -------------------------------------------------
        // RESET SIMULATION
        // -------------------------------------------------

        reset() {

            this.stopPlayback();

            this.result = null;

            this.currentStep = -1;

            QR.Simulation.reset();

            const el = this.elements;

            this.clearTerminal();

            this.log(
                "[OK] Simulation reset.",
                "green"
            );

            this.log(
                "[INFO] Waiting for a new QR payload.",
                "normal"
            );

            el["qrsim-payload"].textContent =
                "Awaiting QR decoding...";

            el["qrsim-payload-type"].textContent =
                "NOT AVAILABLE";

            el["qrsim-engine-status"].textContent =
                "STANDBY";

            el["qrsim-progress-fill"].style.width =
                "0%";

            el["qrsim-step-label"].textContent =
                "STEP 00 / 07";

            el["qrsim-step-name"].textContent =
                "WAITING";

            el["qrsim-explanation-number"].textContent =
                "00";

            el["qrsim-explanation-category"].textContent =
                "SYSTEM INITIALIZATION";

            el["qrsim-explanation-title"].textContent =
                "Waiting for Inspection";

            el["qrsim-explanation-text"].textContent =
                "Start a simulation to understand how QR code " +
                "inspection works, step by step.";

            el["qrsim-explanation-detail"].textContent =
                "Each stage will display its intermediate output " +
                "and explain its purpose.";


            el.pipelineNodes.forEach((node, index) => {

                node.classList.toggle(
                    "active",
                    index === 0
                );

                node.classList.remove("completed");

            });


            // Reset score.
            el["qrsim-risk-score"].textContent = "--";

            el["qrsim-risk-score"].style.color = "";

            el["qrsim-risk-fill"].style.width = "0%";

            el["qrsim-risk-label"].textContent =
                "NOT ANALYZED";

            el["qrsim-risk-label"].style.color = "";


            // Reset findings.
            el["qrsim-finding-count"].textContent =
                "0 FOUND";

            el["qrsim-findings"].replaceChildren();

            const empty = document.createElement("p");

            empty.className = "qrsim-empty";

            empty.textContent =
                "No analysis has been performed.";

            el["qrsim-findings"].appendChild(empty);


            // Reset metadata.
            [
                "qrsim-protocol",
                "qrsim-hostname",
                "qrsim-domain",
                "qrsim-content-type"
            ].forEach(id => {
                el[id].textContent = "--";
            });


            // Reset recommendation.
            const recommendation =
                el["qrsim-recommendation"];

            delete recommendation.dataset.level;

            recommendation.querySelector("p").textContent =
                "Run an inspection to generate a security recommendation.";

            el["qrsim-result-status"].textContent =
                "PENDING";

            this.updatePlaybackControls();

        }

    };


    global.CipherOS.QRInspector.UI = UI;


    // -----------------------------------------------------
    // INITIALIZE AFTER DOM IS READY
    // -----------------------------------------------------

    function initializeQRInterface() {

        UI.init();

    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initializeQRInterface,
            { once: true }
        );

    } else {

        initializeQRInterface();

    }

})(window);
