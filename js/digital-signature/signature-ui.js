
/* =========================================================
   CIPHER OS — DIGITAL SIGNATURE APPLICATION UI
   File: js/digital-signature/signature-ui.js

   Page:
   Page 10 — Digital Signature Application

   Purpose:
   Connects the Digital Signature HTML interface with
   the cryptographic engines.

   Features:
   1. RSA-PSS key generation.
   2. Document upload and validation.
   3. SHA-256 document hashing.
   4. Digital signature generation.
   5. Signature package export.
   6. Public key export.
   7. Signature package import.
   8. Document signature verification.
   9. Document tampering detection.
   10. Download and clipboard operations.

   Dependencies:
   - key-generator.js
   - hash-engine.js
   - signing-engine.js
   - verification-engine.js
   - signature-format.js

   Uses:
   - Browser File API
   - Web Crypto API
   - Blob API
   - Clipboard API

   Security:
   - Private keys remain in browser memory.
   - Imported signature packages are validated.
   - Documents are verified using their original bytes.
   - No document is uploaded to an external server.
========================================================= */

(function (global) {

    "use strict";

    global.CipherOS = global.CipherOS || {};

    const SignatureUI = {

        /* =================================================
           01. CONFIGURATION
        ================================================= */

        MAX_FILE_SIZE: 50 * 1024 * 1024,

        state: {

            keysGenerated: false,

            keyPair: null,

            signFile: null,

            signDigest: null,

            signatureResult: null,

            signaturePackage: null,

            publicKey: null,

            verifyFile: null,

            verifySignatureFile: null,

            busy: false

        },


        /* =================================================
           02. INITIALIZATION
        ================================================= */

        init() {

            // Prevent duplicate initialization.
            if (this.initialized) {
                return;
            }

            this.initialized = true;

            this.cacheElements();

            this.bindEvents();

            this.updateKeyInterface();

            this.updateSignButton();

            this.updateVerifyButton();

            this.notify(
                "Digital Signature engine initialized successfully.",
                "success"
            );

        },


        /**
         * Cache all required HTML elements.
         */
        cacheElements() {

            const ids = [

                "dsa-notification",

                "dsa-generate-keys",
                "dsa-export-public",
                "dsa-reset-keys",

                "dsa-private-status",
                "dsa-public-status",

                "dsa-sign-file",
                "dsa-browse-sign",
                "dsa-sign-dropzone",
                "dsa-sign-file-info",
                "dsa-sign-file-name",
                "dsa-sign-file-size",
                "dsa-remove-sign-file",

                "dsa-hash-status",
                "dsa-hash-output",

                "dsa-sign-document",

                "dsa-sign-result",
                "dsa-sign-result-title",
                "dsa-sign-result-message",

                "dsa-signature-export",
                "dsa-signature-preview",

                "dsa-download-signature",
                "dsa-copy-signature",

                "dsa-step-document",
                "dsa-step-hash",
                "dsa-step-sign",
                "dsa-step-export",

                "dsa-verify-file",
                "dsa-browse-verify",
                "dsa-verify-file-name",

                "dsa-verify-signature",
                "dsa-browse-signature",
                "dsa-verify-signature-name",

                "dsa-verify-button",
                "dsa-clear-verification",

                "dsa-verify-result",
                "dsa-verify-result-icon",
                "dsa-verify-result-title",
                "dsa-verify-result-message",

                "dsa-verification-details",
                "dsa-verification-report"

            ];

            this.el = {};

            ids.forEach(id => {

                const element = document.getElementById(id);

                if (!element) {
                    console.warn(
                        "[CIPHER OS] Missing application element:",
                        id
                    );
                }

                this.el[id] = element;

            });

        },


        /**
         * Safely attach events to available elements.
         */
        on(id, event, callback) {

            const element = this.el[id];

            if (element) {
                element.addEventListener(event, callback);
            }

        },


        /* =================================================
           03. EVENT BINDING
        ================================================= */

        bindEvents() {

            // Key management.
            this.on(
                "dsa-generate-keys",
                "click",
                () => this.generateKeys()
            );

            this.on(
                "dsa-export-public",
                "click",
                () => this.exportPublicKey()
            );

            this.on(
                "dsa-reset-keys",
                "click",
                () => this.resetKeys()
            );


            // Signing document upload.
            this.on(
                "dsa-browse-sign",
                "click",
                () => this.el["dsa-sign-file"]?.click()
            );

            this.on(
                "dsa-sign-file",
                "change",
                event => this.handleSignFile(event)
            );

            this.on(
                "dsa-remove-sign-file",
                "click",
                () => this.removeSignFile()
            );


            // Signing operation.
            this.on(
                "dsa-sign-document",
                "click",
                () => this.signDocument()
            );


            // Signature package download.
            this.on(
                "dsa-download-signature",
                "click",
                () => this.downloadSignature()
            );

            this.on(
                "dsa-copy-signature",
                "click",
                () => this.copySignature()
            );


            // Verification document upload.
            this.on(
                "dsa-browse-verify",
                "click",
                () => this.el["dsa-verify-file"]?.click()
            );

            this.on(
                "dsa-verify-file",
                "change",
                event => this.handleVerifyFile(event)
            );


            // Signature package upload.
            this.on(
                "dsa-browse-signature",
                "click",
                () => this.el["dsa-verify-signature"]?.click()
            );

            this.on(
                "dsa-verify-signature",
                "change",
                event => this.handleVerifySignature(event)
            );


            // Verification.
            this.on(
                "dsa-verify-button",
                "click",
                () => this.verifySignature()
            );

            this.on(
                "dsa-clear-verification",
                "click",
                () => this.clearVerification()
            );


            // Drag and drop support.
            this.bindDragAndDrop();

        },


        /**
         * Enable drag and drop for signing documents.
         */
        bindDragAndDrop() {

            const zone = this.el["dsa-sign-dropzone"];

            if (!zone) return;

            ["dragenter", "dragover"].forEach(eventName => {

                zone.addEventListener(eventName, event => {

                    event.preventDefault();

                    zone.classList.add("dragover");

                });

            });


            ["dragleave", "drop"].forEach(eventName => {

                zone.addEventListener(eventName, event => {

                    event.preventDefault();

                    zone.classList.remove("dragover");

                });

            });


            zone.addEventListener("drop", event => {

                const file = event.dataTransfer?.files?.[0];

                if (file) {
                    this.setSignFile(file);
                }

            });

        },


        /* =================================================
           04. GENERAL UTILITIES
        ================================================= */

        /**
         * Return a required cryptographic module.
         */
        engine(name) {

            const engine = global.CipherOS[name];

            if (!engine) {
                throw new Error(
                    `${name} is unavailable. Check script loading order.`
                );
            }

            return engine;

        },


        /**
         * Display a notification.
         */
        notify(message, type = "success") {

            const element = this.el["dsa-notification"];

            if (!element) return;

            element.textContent = message;

            element.className = `dsa-notification ${type}`;

            element.hidden = false;

        },


        /**
         * Execute an asynchronous operation with error handling.
         */
        async execute(callback, context) {

            if (this.state.busy) {
                return;
            }

            this.state.busy = true;

            this.updateButtons();

            try {

                return await callback();

            } catch (error) {

                console.error(
                    `[CIPHER OS] ${context}:`,
                    error
                );

                this.notify(
                    error?.message || "An unexpected error occurred.",
                    "error"
                );

                return null;

            } finally {

                this.state.busy = false;

                this.updateButtons();

            }

        },


        /**
         * Validate an uploaded file.
         */
        validateFile(file) {

            if (!(file instanceof File)) {
                throw new Error("Please select a valid file.");
            }

            if (file.size === 0) {
                throw new Error("The selected file is empty.");
            }

            if (file.size > this.MAX_FILE_SIZE) {
                throw new Error(
                    "File size exceeds the 50 MB limit."
                );
            }

            return true;

        },


        /**
         * Read original file bytes.
         */
        async readFileBytes(file) {

            this.validateFile(file);

            const buffer = await file.arrayBuffer();

            return new Uint8Array(buffer);

        },


        /**
         * Format file size.
         */
        formatSize(bytes) {

            if (bytes < 1024) {
                return `${bytes} Bytes`;
            }

            if (bytes < 1024 * 1024) {
                return `${(bytes / 1024).toFixed(2)} KB`;
            }

            return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

        },


        /**
         * Download generated data using a temporary Blob URL.
         */
        downloadBlob(blob, filename) {

            if (!(blob instanceof Blob)) {
                throw new Error("Invalid download data.");
            }

            if (!filename || typeof filename !== "string") {
                throw new Error("Invalid download filename.");
            }

            const url = URL.createObjectURL(blob);

            const anchor = document.createElement("a");

            anchor.href = url;
            anchor.download = filename;

            anchor.style.display = "none";

            document.body.appendChild(anchor);

            anchor.click();

            anchor.remove();

            setTimeout(() => {

                URL.revokeObjectURL(url);

            }, 1500);

        },


        /**
         * Convert a filename into a safe download name.
         */
        safeFilename(filename) {

            return filename
                .replace(/[\\/:*?"<>|]/g, "_")
                .replace(/\s+/g, "_")
                .slice(0, 150) || "document";

        },


        /**
         * Reset workflow indicators.
         */
        resetWorkflow() {

            const steps = [

                "dsa-step-document",
                "dsa-step-hash",
                "dsa-step-sign",
                "dsa-step-export"

            ];

            steps.forEach((id, index) => {

                const element = this.el[id];

                if (!element) return;

                element.classList.remove(
                    "active",
                    "completed"
                );

                if (index === 0) {
                    element.classList.add("active");
                }

            });

        },


        /**
         * Activate a particular workflow stage.
         */
        activateStep(index) {

            const steps = [

                "dsa-step-document",
                "dsa-step-hash",
                "dsa-step-sign",
                "dsa-step-export"

            ];

            steps.forEach((id, i) => {

                const element = this.el[id];

                if (!element) return;

                element.classList.remove(
                    "active",
                    "completed"
                );

                if (i < index) {
                    element.classList.add("completed");
                }

                if (i === index) {
                    element.classList.add("active");
                }

            });

        },


        /**
         * Refresh button availability.
         */
        updateButtons() {

            if (this.el["dsa-generate-keys"]) {
                this.el["dsa-generate-keys"].disabled =
                    this.state.busy;
            }

            if (this.el["dsa-reset-keys"]) {
                this.el["dsa-reset-keys"].disabled =
                    this.state.busy;
            }

            if (this.el["dsa-export-public"]) {
                this.el["dsa-export-public"].disabled =
                    this.state.busy || !this.state.keysGenerated;
            }

            this.updateSignButton();

            this.updateVerifyButton();

        },


        /* =================================================
           05. KEY MANAGEMENT
        ================================================= */

        /**
         * Generate a new RSA-PSS key pair.
         */
        async generateKeys() {

            return this.execute(async () => {

                const generator = this.engine("KeyGenerator");

                // A new pair replaces the existing pair.
                const keys = await generator.generate();

                this.state.keyPair = keys;

                this.state.keysGenerated = true;

                // A previous signature must not be associated
                // with a newly generated key pair.
                this.state.signatureResult = null;

                this.state.signaturePackage = null;

                this.state.publicKey = null;

                this.resetSignatureOutput();

                this.updateKeyInterface();

                this.notify(
                    "RSA-PSS 2048-bit key pair generated successfully.",
                    "success"
                );

                return keys;

            }, "Key generation");

        },


        /**
         * Update key generation interface.
         */
        updateKeyInterface() {

            const generated = this.state.keysGenerated;

            const privateStatus =
                this.el["dsa-private-status"];

            const publicStatus =
                this.el["dsa-public-status"];

            if (privateStatus) {

                privateStatus.textContent = generated
                    ? "GENERATED / STORED IN MEMORY"
                    : "NOT GENERATED";

            }

            if (publicStatus) {

                publicStatus.textContent = generated
                    ? "GENERATED / READY"
                    : "NOT GENERATED";

                publicStatus.classList.toggle(
                    "public",
                    generated
                );

            }

            if (privateStatus) {

                privateStatus.classList.toggle(
                    "public",
                    false
                );

            }

            if (this.el["dsa-export-public"]) {

                this.el["dsa-export-public"].disabled =
                    !generated || this.state.busy;

            }

            this.updateSignButton();

        },


        /**
         * Export the public key as a PEM file.
         */
        async exportPublicKey() {

            return this.execute(async () => {

                if (!this.state.keysGenerated) {
                    throw new Error("Generate keys first.");
                }

                const generator = this.engine("KeyGenerator");

                const base64 = await generator.exportPublicKey();

                const pem = [

                    "-----BEGIN PUBLIC KEY-----",

                    base64.match(/.{1,64}/g).join("\n"),

                    "-----END PUBLIC KEY-----"

                ].join("\n");

                this.downloadBlob(

                    new Blob(
                        [pem],
                        { type: "application/x-pem-file" }
                    ),

                    "cipher-os-public-key.pem"

                );

                this.notify(
                    "Public key exported successfully.",
                    "success"
                );

            }, "Public key export");

        },


        /**
         * Reset keys and signing state.
         */
        resetKeys() {

            if (this.state.busy) return;

            const confirmed = global.confirm(
                "Reset the current key pair? The private key will be lost."
            );

            if (!confirmed) return;

            this.engine("KeyGenerator").reset();

            this.state.keysGenerated = false;

            this.state.keyPair = null;

            this.state.publicKey = null;

            this.state.signatureResult = null;

            this.state.signaturePackage = null;

            this.resetSignatureOutput();

            this.updateKeyInterface();

            this.notify(
                "Key pair and associated signing state have been reset.",
                "warning"
            );

        },


        /* =================================================
           06. SIGNING FILE MANAGEMENT
        ================================================= */

        /**
         * Handle the file input event.
         */
        handleSignFile(event) {

            const file = event.target.files?.[0];

            if (file) {
                this.setSignFile(file);
            }

        },


        /**
         * Store and display the selected signing document.
         */
        setSignFile(file) {

            try {

                this.validateFile(file);

                this.state.signFile = file;

                // Clear any signature belonging to the
                // previously selected document.
                this.state.signDigest = null;

                this.state.signatureResult = null;

                this.state.signaturePackage = null;

                const info = this.el["dsa-sign-file-info"];

                if (info) {
                    info.hidden = false;
                }

                if (this.el["dsa-sign-file-name"]) {

                    this.el["dsa-sign-file-name"].textContent =
                        file.name;

                }

                if (this.el["dsa-sign-file-size"]) {

                    this.el["dsa-sign-file-size"].textContent =
                        this.formatSize(file.size);

                }

                if (this.el["dsa-hash-output"]) {

                    this.el["dsa-hash-output"].textContent =
                        "Document selected. Hash not generated yet.";

                }

                if (this.el["dsa-hash-status"]) {

                    this.el["dsa-hash-status"].textContent =
                        "WAITING";

                }

                this.resetSignatureOutput();

                this.resetWorkflow();

                this.activateStep(0);

                this.updateSignButton();

                this.notify(
                    "Document selected successfully.",
                    "success"
                );

            } catch (error) {

                this.notify(error.message, "error");

            }

        },


        /**
         * Remove the selected signing document.
         */
        removeSignFile() {

            if (this.state.busy) return;

            this.state.signFile = null;

            this.state.signDigest = null;

            this.state.signatureResult = null;

            this.state.signaturePackage = null;

            if (this.el["dsa-sign-file"]) {
                this.el["dsa-sign-file"].value = "";
            }

            if (this.el["dsa-sign-file-info"]) {
                this.el["dsa-sign-file-info"].hidden = true;
            }

            if (this.el["dsa-hash-output"]) {

                this.el["dsa-hash-output"].textContent =
                    "No document processed.";

            }

            if (this.el["dsa-hash-status"]) {
                this.el["dsa-hash-status"].textContent = "WAITING";
            }

            this.resetSignatureOutput();

            this.resetWorkflow();

            this.updateSignButton();

        },


        /**
         * Enable signing only when both file and keys exist.
         */
        updateSignButton() {

            const button = this.el["dsa-sign-document"];

            if (!button) return;

            button.disabled =
                this.state.busy ||
                !this.state.keysGenerated ||
                !this.state.signFile;

        },


        /* =================================================
           07. DOCUMENT SIGNING
        ================================================= */

        /**
         * Hash and sign the selected document.
         */
        async signDocument() {

            return this.execute(async () => {

                if (!this.state.keysGenerated) {
                    throw new Error("Generate a key pair first.");
                }

                const file = this.state.signFile;

                if (!file) {
                    throw new Error("Select a document first.");
                }

                this.resetWorkflow();

                this.activateStep(0);

                if (this.el["dsa-sign-result"]) {
                    this.el["dsa-sign-result"].hidden = true;
                }

                if (this.el["dsa-signature-export"]) {
                    this.el["dsa-signature-export"].hidden = true;
                }


                // STEP 1: Read original document bytes.
                const bytes = await this.readFileBytes(file);

                this.activateStep(1);


                // STEP 2: Generate SHA-256 digest.
                const hashEngine = this.engine("HashEngine");

                const digestBytes = await hashEngine.hash(bytes);

                const digest = hashEngine.toHex(digestBytes);

                this.state.signDigest = digest;

                if (this.el["dsa-hash-output"]) {

                    this.el["dsa-hash-output"].textContent = digest;

                }

                if (this.el["dsa-hash-status"]) {

                    this.el["dsa-hash-status"].textContent =
                        "GENERATED";

                }


                // STEP 3: Sign original document bytes.
                this.activateStep(2);

                const signingEngine = this.engine("SigningEngine");

                const signatureResult = await signingEngine.sign(bytes);

                this.state.signatureResult = signatureResult;


                // STEP 4: Export public key.
                const generator = this.engine("KeyGenerator");

                const publicKey = await generator.exportPublicKey();

                this.state.publicKey = publicKey;


                // STEP 5: Create portable signature package.
                const formatter = this.engine("SignatureFormat");

                const packageData = formatter.create({

                    fileName: file.name,

                    fileSize: file.size,

                    digest,

                    signature: signatureResult.base64,

                    publicKey

                });

                this.state.signaturePackage = packageData;

                this.activateStep(3);


                // Update interface.
                this.showSigningResult();

                this.updateSignButton();

                this.notify(
                    "Document successfully signed using RSA-PSS.",
                    "success"
                );

                return packageData;

            }, "Document signing");

        },


        /**
         * Display signing success.
         */
        showSigningResult() {

            const result = this.el["dsa-sign-result"];

            if (result) {
                result.hidden = false;
            }

            if (this.el["dsa-sign-result-title"]) {

                this.el["dsa-sign-result-title"].textContent =
                    "SIGNATURE GENERATED SUCCESSFULLY";

            }

            if (this.el["dsa-sign-result-message"]) {

                this.el["dsa-sign-result-message"].textContent =
                    "The document has been hashed and signed using RSA-PSS / SHA-256.";

            }

            const exportPanel = this.el["dsa-signature-export"];

            if (exportPanel) {
                exportPanel.hidden = false;
            }

            if (this.el["dsa-signature-preview"]) {

                this.el["dsa-signature-preview"].value =
                    this.state.signatureResult.base64;

            }

        },


        /**
         * Clear the signature output interface.
         */
        resetSignatureOutput() {

            if (this.el["dsa-sign-result"]) {
                this.el["dsa-sign-result"].hidden = true;
            }

            if (this.el["dsa-signature-export"]) {
                this.el["dsa-signature-export"].hidden = true;
            }

            if (this.el["dsa-signature-preview"]) {
                this.el["dsa-signature-preview"].value = "";
            }

        },


        /* =================================================
           08. SIGNATURE EXPORT
        ================================================= */

        /**
         * Download the complete JSON signature package.
         */
        downloadSignature() {

            try {

                const packageData = this.state.signaturePackage;

                if (!packageData) {
                    throw new Error("Generate a signature first.");
                }

                const formatter = this.engine("SignatureFormat");

                const json = formatter.stringify(packageData);

                const filename =
                    this.safeFilename(packageData.document.name) +
                    ".signature.json";

                this.downloadBlob(

                    new Blob(
                        [json],
                        { type: "application/json;charset=utf-8" }
                    ),

                    filename

                );

                this.notify(
                    "Digital signature package downloaded.",
                    "success"
                );

            } catch (error) {

                this.notify(error.message, "error");

            }

        },


        /**
         * Copy the Base64 signature to the clipboard.
         */
        async copySignature() {

            try {

                const result = this.state.signatureResult;

                if (!result) {
                    throw new Error("No signature is available.");
                }

                if (!navigator.clipboard?.writeText) {
                    throw new Error(
                        "Clipboard API unavailable. Use HTTPS or localhost."
                    );
                }

                await navigator.clipboard.writeText(result.base64);

                this.notify(
                    "Signature copied to clipboard.",
                    "success"
                );

            } catch (error) {

                this.notify(error.message, "error");

            }

        },


        /* =================================================
           09. VERIFICATION FILE MANAGEMENT
        ================================================= */

        /**
         * Handle original verification document selection.
         */
        handleVerifyFile(event) {

            const file = event.target.files?.[0];

            if (!file) return;

            try {

                this.validateFile(file);

                this.state.verifyFile = file;

                this.el["dsa-verify-file-name"].textContent =
                    `${file.name} (${this.formatSize(file.size)})`;

                this.resetVerificationResult();

                this.updateVerifyButton();

                this.notify(
                    "Verification document selected.",
                    "success"
                );

            } catch (error) {

                event.target.value = "";

                this.notify(error.message, "error");

            }

        },


        /**
         * Handle imported JSON signature package.
         */
        handleVerifySignature(event) {

            const file = event.target.files?.[0];

            if (!file) return;

            try {

                if (file.size === 0) {
                    throw new Error("Signature package is empty.");
                }

                // Prevent excessively large or malformed JSON files.
                if (file.size > 1024 * 1024) {
                    throw new Error(
                        "Signature package exceeds the 1 MB limit."
                    );
                }

                if (!file.name.toLowerCase().endsWith(".json")) {
                    throw new Error(
                        "Please select a JSON signature package."
                    );
                }

                this.state.verifySignatureFile = file;

                this.el["dsa-verify-signature-name"].textContent =
                    `${file.name} (${this.formatSize(file.size)})`;

                this.resetVerificationResult();

                this.updateVerifyButton();

                this.notify(
                    "Signature package selected.",
                    "success"
                );

            } catch (error) {

                event.target.value = "";

                this.notify(error.message, "error");

            }

        },


        /**
         * Enable verification when both files are selected.
         */
        updateVerifyButton() {

            const button = this.el["dsa-verify-button"];

            if (!button) return;

            button.disabled =
                this.state.busy ||
                !this.state.verifyFile ||
                !this.state.verifySignatureFile;

        },


        /* =================================================
           10. SIGNATURE VERIFICATION
        ================================================= */

        /**
         * Verify an uploaded document against a signature package.
         */
        async verifySignature() {

            return this.execute(async () => {

                const documentFile = this.state.verifyFile;

                const signatureFile =
                    this.state.verifySignatureFile;

                if (!documentFile || !signatureFile) {
                    throw new Error(
                        "Select both the document and signature package."
                    );
                }


                // STEP 1: Parse signature package.
                const signatureText = await signatureFile.text();

                const formatter = this.engine("SignatureFormat");

                const packageData = formatter.parse(signatureText);


                // STEP 2: Read original document bytes.
                const documentBytes =
                    await this.readFileBytes(documentFile);


                // STEP 3: Check document size.
                if (documentBytes.length !== packageData.document.size) {

                    this.showVerificationResult({

                        valid: false,

                        title: "DOCUMENT SIZE MISMATCH",

                        message:
                            "The selected document size differs from the signed document.",

                        reason: "DOCUMENT_SIZE_MISMATCH",

                        packageData

                    });

                    return false;

                }


                // STEP 4: Calculate document SHA-256.
                const hashEngine = this.engine("HashEngine");

                const currentDigestBytes =
                    await hashEngine.hash(documentBytes);

                const currentDigest =
                    hashEngine.toHex(currentDigestBytes);


                // STEP 5: Compare document digest.
                // If it differs, the document has changed.
                if (currentDigest !== packageData.document.digest) {

                    this.showVerificationResult({

                        valid: false,

                        title: "DOCUMENT TAMPERING DETECTED",

                        message:
                            "The document content does not match the original signed document.",

                        reason: "HASH_MISMATCH",

                        packageData,

                        currentDigest

                    });

                    return false;

                }


                // STEP 6: Import public key.
                const verificationEngine =
                    this.engine("VerificationEngine");

                const publicKey =
                    await verificationEngine.importPublicKey(
                        packageData.publicKey.data
                    );


                // STEP 7: Decode signature.
                const signatureBytes =
                    verificationEngine.fromBase64(
                        packageData.signature.data
                    );

                if (
                    signatureBytes.length !==
                    packageData.signature.byteLength
                ) {
                    throw new Error(
                        "Signature byte length does not match its package metadata."
                    );
                }


                // STEP 8: Verify RSA-PSS signature.
                const verification =
                    await verificationEngine.verify(
                        publicKey,
                        signatureBytes,
                        documentBytes
                    );


                // STEP 9: Display final result.
                this.showVerificationResult({

                    valid: verification.valid,

                    title: verification.valid
                        ? "SIGNATURE VERIFIED"
                        : "SIGNATURE INVALID",

                    message: verification.message,

                    reason: verification.valid
                        ? "CRYPTOGRAPHIC_VERIFICATION_SUCCESS"
                        : "CRYPTOGRAPHIC_VERIFICATION_FAILED",

                    packageData,

                    currentDigest,

                    verification

                });


                this.notify(
                    verification.valid
                        ? "Digital signature successfully verified."
                        : "Signature verification failed.",
                    verification.valid ? "success" : "error"
                );

                return verification.valid;

            }, "Signature verification");

        },


        /**
         * Display verification result and technical report.
         */
        showVerificationResult(data) {

            const {

                valid,
                title,
                message,
                reason,
                packageData,
                currentDigest,
                verification

            } = data;

            const result = this.el["dsa-verify-result"];

            if (result) {

                result.hidden = false;

                result.classList.remove(
                    "success",
                    "failure"
                );

                result.classList.add(
                    valid ? "success" : "failure"
                );

            }

            if (this.el["dsa-verify-result-icon"]) {

                this.el["dsa-verify-result-icon"].textContent =
                    valid ? "✓" : "×";

            }

            if (this.el["dsa-verify-result-title"]) {

                this.el["dsa-verify-result-title"].textContent =
                    title;

            }

            if (this.el["dsa-verify-result-message"]) {

                this.el["dsa-verify-result-message"].textContent =
                    message;

            }


            // Build technical verification report.
            const report = {

                status: valid ? "VALID" : "INVALID",

                reason,

                algorithm: packageData.algorithm.signature,

                hashAlgorithm: packageData.algorithm.hash,

                keyLength: packageData.algorithm.modulusLength,

                documentName: packageData.document.name,

                uploadedDocument: this.state.verifyFile.name,

                documentSize: packageData.document.size,

                originalDigest: packageData.document.digest,

                currentDigest: currentDigest || "NOT MATCHED / NOT CALCULATED",

                digestMatch:
                    currentDigest
                        ? currentDigest === packageData.document.digest
                        : false,

                cryptographicVerification:
                    verification
                        ? verification.status
                        : "NOT PERFORMED",

                checkedBytes:
                    verification
                        ? verification.checkedBytes
                        : 0,

                checkedAt: new Date().toISOString()

            };

            const details =
                this.el["dsa-verification-details"];

            if (details) {
                details.hidden = false;
            }

            if (this.el["dsa-verification-report"]) {

                this.el["dsa-verification-report"].textContent =
                    JSON.stringify(report, null, 4);

            }

        },


        /**
         * Reset verification result.
         */
        resetVerificationResult() {

            const result = this.el["dsa-verify-result"];

            if (result) {

                result.hidden = true;

                result.classList.remove(
                    "success",
                    "failure"
                );

            }

            if (this.el["dsa-verification-details"]) {

                this.el["dsa-verification-details"].hidden = true;

            }

            if (this.el["dsa-verification-report"]) {

                this.el["dsa-verification-report"].textContent = "";

            }

        },


        /**
         * Clear all verification selections.
         */
        clearVerification() {

            if (this.state.busy) return;

            this.state.verifyFile = null;

            this.state.verifySignatureFile = null;

            if (this.el["dsa-verify-file"]) {
                this.el["dsa-verify-file"].value = "";
            }

            if (this.el["dsa-verify-signature"]) {
                this.el["dsa-verify-signature"].value = "";
            }

            if (this.el["dsa-verify-file-name"]) {

                this.el["dsa-verify-file-name"].textContent =
                    "No document selected.";

            }

            if (this.el["dsa-verify-signature-name"]) {

                this.el["dsa-verify-signature-name"].textContent =
                    "No signature selected.";

            }

            this.resetVerificationResult();

            this.updateVerifyButton();

            this.notify(
                "Verification inputs cleared.",
                "warning"
            );

        }

    };


    /* =====================================================
       11. APPLICATION STARTUP
    ===================================================== */

    function initializeSignatureApplication() {

        SignatureUI.init();

    }


    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initializeSignatureApplication,
            { once: true }
        );

    } else {

        initializeSignatureApplication();

    }


    // Expose the application controller.
    global.CipherOS.SignatureUI = SignatureUI;

})(window);
