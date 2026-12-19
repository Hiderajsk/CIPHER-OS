
/* =========================================================
   CIPHER OS — DIGITAL SIGNATURE SIMULATION
   File: js/digital-signature/signature-simulation.js

   Purpose:
   Controls the complete Digital Signature educational
   simulation and connects the cryptographic engines.

   Dependencies:
   - hash-engine.js
   - signing-engine.js
   - verification-engine.js

   Uses:
   window.CipherOS
========================================================= */

(function (global) {

    "use strict";

    global.CipherOS = global.CipherOS || {};

    const Simulation = {

        initialized: false,

        currentStep: 0,

        playing: false,

        timer: null,

        originalDocument: "",

        modifiedDocument: "",

        hashResult: null,

        signatureResult: null,

        verificationResult: null,

        keys: null,

        totalSteps: 5,


        /* =================================================
           DOM ELEMENTS
        ================================================= */

        elements: {},


        cacheElements() {

            const ids = [

                "dss-document",
                "dss-character-count",
                "dss-progress-label",
                "dss-step-title",
                "dss-step-status",
                "dss-step-description",
                "dss-visual-content",
                "dss-output-type",
                "dss-technical-data",

                "dss-previous",
                "dss-play",
                "dss-next",
                "dss-reset",

                "dss-tamper",
                "dss-restore",
                "dss-verification-result"

            ];

            ids.forEach(id => {

                this.elements[id] = document.getElementById(id);

            });

        },


        /* =================================================
           INITIALIZATION
        ================================================= */

        init() {

            if (this.initialized) return;

            const workspace = document.getElementById(
                "desktop-workspace"
            );

            if (!workspace ||
                !workspace.querySelector(".dss-interface")) {
                return;
            }

            this.cacheElements();

            if (!this.elements["dss-document"]) return;

            this.initialized = true;

            this.originalDocument =
                this.elements["dss-document"].value;

            this.bindEvents();

            this.updateCharacterCount();

            this.renderStep(0);

            console.log(
                "[CIPHER OS] Digital Signature Simulation initialized."
            );

        },


        /* =================================================
           EVENT LISTENERS
        ================================================= */

        bindEvents() {

            const el = this.elements;

            el["dss-previous"].addEventListener(
                "click",
                () => this.previous()
            );

            el["dss-next"].addEventListener(
                "click",
                () => this.next()
            );

            el["dss-play"].addEventListener(
                "click",
                () => this.togglePlay()
            );

            el["dss-reset"].addEventListener(
                "click",
                () => this.reset()
            );

            el["dss-document"].addEventListener(
                "input",
                () => this.onDocumentChange()
            );

            el["dss-tamper"].addEventListener(
                "click",
                () => this.tamperDocument()
            );

            el["dss-restore"].addEventListener(
                "click",
                () => this.restoreDocument()
            );

        },


        /* =================================================
           DOCUMENT INPUT
        ================================================= */

        onDocumentChange() {

            this.pause();

            this.updateCharacterCount();

            this.invalidateResults();

            this.currentStep = 0;

            this.renderStep(0);

        },


        updateCharacterCount() {

            const text = this.elements["dss-document"].value;

            this.elements["dss-character-count"].textContent =
                `${text.length} CHARACTERS`;

        },


        getDocument() {

            const value = this.elements["dss-document"].value;

            if (!value.trim()) {
                throw new Error(
                    "Please enter document content first."
                );
            }

            return value;

        },


        invalidateResults() {

            this.hashResult = null;

            this.signatureResult = null;

            this.verificationResult = null;

            this.keys = null;

            global.CipherOS.SigningEngine.reset();

            this.updateResult(
                "AWAITING SIGNATURE",
                "The document has changed. Generate a new signature.",
                "pending"
            );

        },


        /* =================================================
           SIMULATION NAVIGATION
        ================================================= */

        async previous() {

            this.pause();

            if (this.currentStep > 0) {

                this.currentStep--;

                await this.renderStep(this.currentStep);

            }

        },


        async next() {

            this.pause();

            if (this.currentStep < this.totalSteps - 1) {

                this.currentStep++;

                await this.renderStep(this.currentStep);

            }

        },


        togglePlay() {

            if (this.playing) {

                this.pause();

            } else {

                this.play();

            }

        },


        play() {

            if (this.playing) return;

            if (this.currentStep >= this.totalSteps - 1) {

                this.currentStep = 0;

            }

            this.playing = true;

            this.updatePlayButton();

            this.timer = window.setInterval(async () => {

                if (!this.playing) return;

                if (this.currentStep >= this.totalSteps - 1) {

                    this.pause();

                    return;

                }

                this.currentStep++;

                await this.renderStep(this.currentStep);

            }, 2200);

            this.renderStep(this.currentStep);

        },


        pause() {

            this.playing = false;

            if (this.timer !== null) {

                clearInterval(this.timer);

                this.timer = null;

            }

            this.updatePlayButton();

        },


        updatePlayButton() {

            const button = this.elements["dss-play"];

            button.textContent = this.playing
                ? "Ⅱ PAUSE"
                : "▶ PLAY";

        },


        /* =================================================
           RESET
        ================================================= */

        reset() {

            this.pause();

            this.currentStep = 0;

            this.hashResult = null;

            this.signatureResult = null;

            this.verificationResult = null;

            this.keys = null;

            this.modifiedDocument = "";

            global.CipherOS.SigningEngine.reset();

            this.elements["dss-document"].value =
                this.originalDocument;

            this.updateCharacterCount();

            this.updateResult(
                "AWAITING VERIFICATION",
                "Generate a signature to begin the integrity test.",
                "pending"
            );

            this.renderStep(0);

        },


        /* =================================================
           STEP EXECUTION
        ================================================= */

        async renderStep(step) {

            this.currentStep = step;

            this.updateWorkflow();

            const handlers = [

                () => this.stepDocument(),

                () => this.stepHash(),

                () => this.stepSigning(),

                () => this.stepVerification(),

                () => this.stepResult()

            ];

            const descriptions = [

                {
                    title: "Document Input",
                    description:
                        "The original document is converted into UTF-8 bytes."
                },

                {
                    title: "SHA-256 Hashing",
                    description:
                        "SHA-256 processes the document and produces a 256-bit message digest."
                },

                {
                    title: "Private Key Signing",
                    description:
                        "RSA-PSS generates a digital signature using the owner's private key."
                },

                {
                    title: "Public Key Verification",
                    description:
                        "The corresponding public key verifies the signature against the original document."
                },

                {
                    title: "Verification Result",
                    description:
                        "The simulation displays whether the document signature is valid or invalid."
                }

            ];

            const info = descriptions[step];

            this.elements["dss-step-title"].textContent =
                info.title;

            this.elements["dss-step-description"].textContent =
                info.description;

            this.elements["dss-step-status"].textContent =
                "PROCESSING";

            try {

                await handlers[step]();

                this.elements["dss-step-status"].textContent =
                    "COMPLETED";

            } catch (error) {

                this.elements["dss-step-status"].textContent =
                    "ERROR";

                this.showTechnicalError(error);

                this.pause();

                this.notify(
                    "SIMULATION ERROR",
                    error.message,
                    "error"
                );

            }

            this.elements["dss-progress-label"].textContent =
                `STEP ${String(step + 1).padStart(2, "0")} / 05`;

        },


        /* =================================================
           STEP 1 — DOCUMENT INPUT
        ================================================= */

        async stepDocument() {

            const text = this.getDocument();

            const bytes = new TextEncoder().encode(text);

            this.originalDocument = text;

            this.setVisual(`
                <div class="dss-document-visual">

                    <div class="dss-document-symbol">DOC</div>

                    <div>
                        <strong>DOCUMENT RECEIVED</strong>
                        <small>${bytes.length} UTF-8 BYTES</small>
                    </div>

                </div>

                <div class="dss-data-preview">
                    <span>DOCUMENT CONTENT</span>
                    <p>${this.escapeHTML(text.slice(0, 180))}</p>
                </div>
            `);

            this.setTechnical(
                "UTF-8 ENCODING",
                `Document Length : ${text.length} characters\n` +
                `Byte Length     : ${bytes.length} bytes\n` +
                `Binary Preview  : ${this.previewBinary(bytes)}\n\n` +
                "Document successfully converted into UTF-8 bytes."
            );

        },


        /* =================================================
           STEP 2 — SHA-256 HASHING
        ================================================= */

        async stepHash() {

            const text = this.getDocument();

            this.hashResult =
                await global.CipherOS.HashEngine.generate(text);

            this.setVisual(`
                <div class="dss-hash-visual">

                    <div class="dss-process-node">
                        DOCUMENT
                        <small>${this.hashResult.byteLength} BYTES</small>
                    </div>

                    <div class="dss-process-arrow">↓</div>

                    <div class="dss-process-node active">
                        SHA-256
                        <small>HASH FUNCTION</small>
                    </div>

                    <div class="dss-process-arrow">↓</div>

                    <div class="dss-process-node success">
                        256-BIT DIGEST
                        <small>32 BYTES</small>
                    </div>

                </div>

                <div class="dss-digest-box">
                    <span>MESSAGE DIGEST</span>
                    <code>${this.hashResult.hex}</code>
                </div>
            `);

            this.setTechnical(
                "SHA-256 DIGEST",
                `Algorithm        : SHA-256\n` +
                `Input Length     : ${this.hashResult.byteLength} bytes\n` +
                `Output Length    : 256 bits\n` +
                `Digest Length    : ${this.hashResult.digest.length} bytes\n\n` +
                `MESSAGE DIGEST:\n${this.hashResult.hex}`
            );

        },


        /* =================================================
           STEP 3 — PRIVATE KEY SIGNING
        ================================================= */

        async stepSigning() {

            const text = this.getDocument();

            if (!this.hashResult) {

                this.hashResult =
                    await global.CipherOS.HashEngine.generate(text);

            }

            this.keys =
                await global.CipherOS.SigningEngine.generateKeys();

            this.signatureResult =
                await global.CipherOS.SigningEngine.sign(
                    new TextEncoder().encode(text)
                );

            this.setVisual(`
                <div class="dss-signing-visual">

                    <div class="dss-signing-key">
                        <span>PRIVATE KEY</span>
                        <strong>RSA-2048</strong>
                        <small>OWNER ONLY</small>
                    </div>

                    <div class="dss-process-arrow">↓</div>

                    <div class="dss-signature-output">
                        <span>DIGITAL SIGNATURE GENERATED</span>
                        <strong>${this.signatureResult.byteLength} BYTES</strong>
                    </div>

                </div>

                <div class="dss-digest-box">
                    <span>SIGNATURE PREVIEW (BASE64)</span>
                    <code>${this.signatureResult.base64.slice(0, 100)}...</code>
                </div>
            `);

            this.setTechnical(
                "RSA-PSS SIGNATURE",
                `Algorithm       : RSA-PSS\n` +
                `Key Size        : 2048 bits\n` +
                `Hash Algorithm  : SHA-256\n` +
                `Salt Length     : 32 bytes\n` +
                `Signature Size  : ${this.signatureResult.byteLength} bytes\n\n` +
                `SIGNATURE (BASE64):\n${this.signatureResult.base64}`
            );

        },


        /* =================================================
           STEP 4 — PUBLIC KEY VERIFICATION
        ================================================= */

        async stepVerification() {

            if (!this.signatureResult || !this.keys) {

                throw new Error(
                    "Generate a signature before verification."
                );

            }

            const document = this.getDocument();

            this.verificationResult =
                await global.CipherOS.VerificationEngine.verify(

                    this.keys.publicKey,

                    this.signatureResult.signature,

                    document

                );

            const valid = this.verificationResult.valid;

            this.setVisual(`
                <div class="dss-verification-visual">

                    <div class="dss-public-key">
                        PUBLIC KEY
                        <strong>RSA-2048</strong>
                    </div>

                    <div class="dss-process-arrow">↓</div>

                    <div class="dss-verification-status ${valid ? "success" : "failure"}">
                        ${valid ? "SIGNATURE VALID" : "SIGNATURE INVALID"}
                    </div>

                </div>
            `);

            this.setTechnical(
                "SIGNATURE VERIFICATION",
                `Algorithm        : RSA-PSS\n` +
                `Hash             : SHA-256\n` +
                `Verification     : ${valid ? "SUCCESS" : "FAILED"}\n` +
                `Checked Bytes    : ${this.verificationResult.checkedBytes}\n\n` +
                this.verificationResult.message
            );

            this.updateResult(

                valid ? "SIGNATURE VERIFIED" : "SIGNATURE INVALID",

                this.verificationResult.message,

                valid ? "success" : "failure"

            );

        },


        /* =================================================
           STEP 5 — FINAL RESULT
        ================================================= */

        async stepResult() {

            if (!this.signatureResult) {

                throw new Error(
                    "No signature exists. Complete the signing step first."
                );

            }

            if (!this.verificationResult) {

                await this.stepVerification();

            }

            const valid = this.verificationResult.valid;

            this.setVisual(`
                <div class="dss-final-result ${valid ? "success" : "failure"}">

                    <div class="dss-final-icon">
                        ${valid ? "✓" : "✕"}
                    </div>

                    <strong>
                        ${valid ? "DOCUMENT AUTHENTICATED" : "INTEGRITY CHECK FAILED"}
                    </strong>

                    <span>
                        ${valid
                            ? "The digital signature is valid."
                            : "The document does not match the signed content."}
                    </span>

                </div>
            `);

            this.setTechnical(
                "FINAL VERIFICATION REPORT",
                `Signature Status : ${valid ? "VALID" : "INVALID"}\n` +
                `Algorithm        : RSA-PSS\n` +
                `Hash             : SHA-256\n` +
                `Key Size         : 2048 bits\n\n` +
                `Document Integrity: ${valid ? "PRESERVED" : "NOT VERIFIED"}`
            );

        },


        /* =================================================
           DOCUMENT TAMPERING
        ================================================= */

        async tamperDocument() {

            this.pause();

            if (!this.signatureResult || !this.keys) {

                this.notify(
                    "SIGNATURE REQUIRED",
                    "Complete the signing process before modifying the document.",
                    "warning"
                );

                return;

            }

            const current =
                this.elements["dss-document"].value;

            this.modifiedDocument =
                current + "\n[UNAUTHORIZED MODIFICATION]";

            this.elements["dss-document"].value =
                this.modifiedDocument;

            this.updateCharacterCount();

            this.verificationResult =
                await global.CipherOS.VerificationEngine.verify(

                    this.keys.publicKey,

                    this.signatureResult.signature,

                    this.modifiedDocument

                );

            this.updateResult(
                "TAMPERING DETECTED",
                "The document was modified. The original signature is no longer valid.",
                "failure"
            );

            this.currentStep = 3;

            this.renderTamperingVisual();

            this.updateWorkflow();

            this.notify(
                "DOCUMENT MODIFIED",
                "Verification failed as expected.",
                "warning"
            );

        },


        /* =================================================
           RESTORE ORIGINAL DOCUMENT
        ================================================= */

        async restoreDocument() {

            this.pause();

            if (!this.signatureResult || !this.keys) {

                this.elements["dss-document"].value =
                    this.originalDocument;

                this.updateCharacterCount();

                this.renderStep(0);

                return;

            }

            this.elements["dss-document"].value =
                this.originalDocument;

            this.updateCharacterCount();

            this.verificationResult =
                await global.CipherOS.VerificationEngine.verify(

                    this.keys.publicKey,

                    this.signatureResult.signature,

                    this.originalDocument

                );

            this.currentStep = 4;

            this.updateWorkflow();

            this.updateResult(
                "ORIGINAL DOCUMENT RESTORED",
                "The original document successfully passes verification again.",
                "success"
            );

            this.setVisual(`
                <div class="dss-final-result success">
                    <div class="dss-final-icon">✓</div>
                    <strong>INTEGRITY RESTORED</strong>
                    <span>Original signature successfully verified.</span>
                </div>
            `);

            this.setTechnical(
                "RESTORATION REPORT",
                "Original document restored.\n" +
                "RSA-PSS verification: SUCCESS\n" +
                "Document integrity: PRESERVED"
            );

        },


        renderTamperingVisual() {

            this.setVisual(`
                <div class="dss-final-result failure">

                    <div class="dss-final-icon">✕</div>

                    <strong>DOCUMENT TAMPERING DETECTED</strong>

                    <span>
                        The modified content does not match the original signature.
                    </span>

                </div>
            `);

            this.setTechnical(
                "TAMPERING DETECTION",
                `Original Signature : PRESERVED\n` +
                `Document Modified  : YES\n` +
                `Verification       : FAILED\n\n` +
                "The existing signature cannot authenticate the modified document."
            );

        },


        /* =================================================
           UI HELPERS
        ================================================= */

        setVisual(html) {

            this.elements["dss-visual-content"].innerHTML = html;

        },


        setTechnical(type, content) {

            this.elements["dss-output-type"].textContent = type;

            this.elements["dss-technical-data"].textContent =
                content;

        },


        updateWorkflow() {

            const nodes = document.querySelectorAll(
                ".dss-workflow-node"
            );

            nodes.forEach((node, index) => {

                node.classList.toggle(
                    "active",
                    index === this.currentStep
                );

                node.classList.toggle(
                    "completed",
                    index < this.currentStep
                );

            });

            this.elements["dss-progress-label"].textContent =
                `STEP ${String(this.currentStep + 1).padStart(2, "0")} / 05`;

            this.elements["dss-previous"].disabled =
                this.currentStep === 0;

            this.elements["dss-next"].disabled =
                this.currentStep === this.totalSteps - 1;

        },


        updateResult(title, message, status) {

            const container =
                this.elements["dss-verification-result"];

            container.className = `dss-result ${status}`;

            container.innerHTML = `

                <span class="dss-result-icon">
                    ${status === "success" ? "✓" :
                      status === "failure" ? "✕" : "?"}
                </span>

                <div>
                    <strong>${this.escapeHTML(title)}</strong>
                    <p>${this.escapeHTML(message)}</p>
                </div>

            `;

        },


        previewBinary(bytes) {

            return Array.from(bytes.slice(0, 8))
                .map(byte =>
                    byte.toString(2).padStart(8, "0")
                )
                .join(" ");

        },


        escapeHTML(value) {

            return String(value).replace(
                /[&<>"']/g,
                character => ({

                    "&": "&amp;",
                    "<": "&lt;",
                    ">": "&gt;",
                    '"': "&quot;",
                    "'": "&#039;"

                })[character]
            );

        },


        showTechnicalError(error) {

            this.setTechnical(
                "EXECUTION ERROR",
                error.message || "Unknown simulation error."
            );

        },


        notify(title, message, type) {

            global.CipherOS.Notifications?.notify(
                title,
                message,
                type
            );

        }

    };


    /* =====================================================
       PUBLIC INITIALIZATION
    ===================================================== */

    global.CipherOS.DigitalSignatureSimulation = Simulation;

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            () => Simulation.init(),
            { once: true }
        );

    } else {

        Simulation.init();

    }

})(window);
