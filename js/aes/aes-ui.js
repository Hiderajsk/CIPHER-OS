
/**
 * =========================================================
 * CIPHER OS — AES APPLICATION UI CONTROLLER
 * File: js/aes/aes-ui.js
 *
 * Page: 13 — AES Practical Application
 *
 * Responsibilities:
 * - Manage encryption/decryption interface.
 * - Handle file selection.
 * - Validate password inputs.
 * - Execute encryption and decryption.
 * - Display operation results.
 * - Download generated files.
 *
 * All cryptographic operations are delegated to
 * separate AES modules.
 * =========================================================
 */

import { AESEncryption } from "./encryption.js";
import { AESDecryption } from "./decryption.js";

import { FileHandler } from "../shared/file-handler.js";
import { Download } from "../shared/download.js";
import { Validation } from "../shared/validation.js";
import { ErrorHandler } from "../shared/error-handler.js";


/* =========================================================
   01. APPLICATION CONTROLLER
========================================================= */

class AESApplication {

    constructor() {

        this.mode = "encrypt";

        this.selectedFile = null;

        this.result = null;

        this.processing = false;

        this.elements = {};

        this.initialize();

    }


    /* =====================================================
       02. INITIALIZATION
    ====================================================== */

    initialize() {

        this.cacheElements();

        this.bindEvents();

        this.updateMode();

        this.updatePasswordStrength();

        this.setProgress(0, "WAITING");

        console.info("[CIPHER OS] AES Application initialized.");

    }


    /**
     * Cache frequently accessed DOM elements.
     */
    cacheElements() {

        const ids = [

            "aes-encrypt-mode",
            "aes-decrypt-mode",

            "aes-file-input",
            "aes-file-dropzone",
            "aes-selected-file",
            "aes-file-name",
            "aes-file-size",
            "aes-remove-file",
            "aes-file-heading",

            "aes-password",
            "aes-confirm-password",
            "aes-confirm-group",

            "aes-toggle-password",
            "aes-strength-fill",
            "aes-strength-label",

            "aes-execute",
            "aes-execute-label",

            "aes-processing-section",
            "aes-processing-status",
            "aes-processing-message",
            "aes-processing-percent",
            "aes-processing-stage",
            "aes-processing-time",
            "aes-progress-fill",

            "aes-result-section",
            "aes-result-status",
            "aes-result-icon",
            "aes-result-title",
            "aes-result-description",
            "aes-result-filename",
            "aes-result-size",
            "aes-download-result",

            "aes-error-message"

        ];

        ids.forEach(id => {

            this.elements[id] = document.getElementById(id);

            if (!this.elements[id]) {
                console.warn(`[AES] Missing element: ${id}`);
            }

        });

    }


    /* =====================================================
       03. EVENT BINDING
    ====================================================== */

    bindEvents() {

        const el = this.elements;

        el["aes-encrypt-mode"]?.addEventListener(
            "click",
            () => this.setMode("encrypt")
        );

        el["aes-decrypt-mode"]?.addEventListener(
            "click",
            () => this.setMode("decrypt")
        );

        el["aes-file-dropzone"]?.addEventListener(
            "click",
            () => el["aes-file-input"]?.click()
        );

        el["aes-file-dropzone"]?.addEventListener(
            "keydown",
            event => {

                if (event.key === "Enter" || event.key === " ") {

                    event.preventDefault();

                    el["aes-file-input"]?.click();

                }

            }
        );

        el["aes-file-input"]?.addEventListener(
            "change",
            event => this.handleFileSelection(
                event.target.files?.[0]
            )
        );

        el["aes-remove-file"]?.addEventListener(
            "click",
            () => this.removeFile()
        );

        el["aes-toggle-password"]?.addEventListener(
            "click",
            () => this.togglePasswordVisibility()
        );

        el["aes-password"]?.addEventListener(
            "input",
            () => this.updatePasswordStrength()
        );

        el["aes-execute"]?.addEventListener(
            "click",
            () => this.executeOperation()
        );

        el["aes-download-result"]?.addEventListener(
            "click",
            () => this.downloadResult()
        );

        // Drag and drop support.
        const dropzone = el["aes-file-dropzone"];

        if (dropzone) {

            ["dragenter", "dragover"].forEach(type => {

                dropzone.addEventListener(type, event => {

                    event.preventDefault();

                    if (!this.processing) {
                        dropzone.classList.add("drag-active");
                    }

                });

            });

            ["dragleave", "drop"].forEach(type => {

                dropzone.addEventListener(type, event => {

                    event.preventDefault();

                    dropzone.classList.remove("drag-active");

                });

            });

            dropzone.addEventListener("drop", event => {

                if (this.processing) return;

                const file = event.dataTransfer?.files?.[0];

                if (file) {
                    this.handleFileSelection(file);
                }

            });

        }

    }


    /* =====================================================
       04. OPERATION MODE
    ====================================================== */

    setMode(mode) {

        if (this.processing) return;

        if (!["encrypt", "decrypt"].includes(mode)) return;

        this.mode = mode;

        this.updateMode();

        this.removeFile();

        this.clearResult();

        this.clearError();

        this.elements["aes-password"].value = "";

        this.elements["aes-confirm-password"].value = "";

        this.updatePasswordStrength();

    }


    updateMode() {

        const encrypt =
            this.mode === "encrypt";

        this.elements["aes-encrypt-mode"]
            ?.classList.toggle("active", encrypt);

        this.elements["aes-decrypt-mode"]
            ?.classList.toggle("active", !encrypt);

        this.elements["aes-encrypt-mode"]
            ?.setAttribute("aria-pressed", String(encrypt));

        this.elements["aes-decrypt-mode"]
            ?.setAttribute("aria-pressed", String(!encrypt));

        this.elements["aes-file-heading"].textContent =
            encrypt ? "SELECT SOURCE FILE" : "SELECT ENCRYPTED FILE";

        this.elements["aes-execute-label"].textContent =
            encrypt ? "ENCRYPT FILE" : "DECRYPT FILE";

        this.elements["aes-confirm-group"].hidden = !encrypt;

        this.elements["aes-file-input"].accept =
            encrypt ? "" : ".cipher,application/octet-stream";

        this.elements["aes-file-dropzone"].querySelector("h4")
            .textContent = encrypt
                ? "DROP YOUR FILE HERE"
                : "DROP YOUR .CIPHER FILE HERE";

        this.elements["aes-file-dropzone"].querySelector("p")
            .textContent = encrypt
                ? "or click to browse your device"
                : "Select an encrypted CIPHER OS package";

    }


    /* =====================================================
       05. FILE HANDLING
    ====================================================== */

    handleFileSelection(file) {

        if (this.processing || !file) return;

        this.clearError();

        this.clearResult();

        try {

            FileHandler.validate(
                file,
                50 * 1024 * 1024
            );

            // Decryption accepts only our package format.
            if (
                this.mode === "decrypt" &&
                !file.name.toLowerCase().endsWith(".cipher")
            ) {

                throw new Error(
                    "Please select a valid .cipher encrypted file."
                );

            }

            this.selectedFile = file;

            this.displaySelectedFile(file);

        } catch (error) {

            this.showError(error);

        }

    }


    displaySelectedFile(file) {

        const el = this.elements;

        el["aes-selected-file"].hidden = false;

        el["aes-file-dropzone"].hidden = true;

        el["aes-file-name"].textContent = file.name;

        el["aes-file-size"].textContent =
            FileHandler.formatSize(file.size);

    }


    removeFile() {

        if (this.processing) return;

        this.selectedFile = null;

        this.elements["aes-file-input"].value = "";

        this.elements["aes-selected-file"].hidden = true;

        this.elements["aes-file-dropzone"].hidden = false;

        this.clearResult();

    }


    /* =====================================================
       06. PASSWORD VISIBILITY
    ====================================================== */

    togglePasswordVisibility() {

        const password = this.elements["aes-password"];

        const confirmation =
            this.elements["aes-confirm-password"];

        const show = password.type === "password";

        password.type = show ? "text" : "password";

        confirmation.type = show ? "text" : "password";

        this.elements["aes-toggle-password"].textContent =
            show ? "HIDE" : "SHOW";

        this.elements["aes-toggle-password"].setAttribute(
            "aria-label",
            show ? "Hide password" : "Show password"
        );

    }


    /* =====================================================
       07. PASSWORD STRENGTH
    ====================================================== */

    updatePasswordStrength() {

        const password = this.elements["aes-password"]?.value || "";

        let score = 0;

        if (password.length >= 12) score++;

        if (password.length >= 16) score++;

        if (/[a-z]/.test(password)) score++;

        if (/[A-Z]/.test(password)) score++;

        if (/[0-9]/.test(password)) score++;

        if (/[^a-zA-Z0-9]/.test(password)) score++;

        const strength = Math.min(
            100,
            Math.round(score / 6 * 100)
        );

        const labels = [
            "NOT SET",
            "VERY WEAK",
            "WEAK",
            "FAIR",
            "GOOD",
            "STRONG",
            "VERY STRONG"
        ];

        this.elements["aes-strength-fill"].style.width =
            `${strength}%`;

        this.elements["aes-strength-label"].textContent =
            `PASSWORD STRENGTH: ${labels[score]}`;

        this.elements["aes-strength-fill"].className =
            `aes-strength-level strength-${score}`;

    }


    /* =====================================================
       08. INPUT VALIDATION
    ====================================================== */

    validateInputs() {

        if (!this.selectedFile) {
            throw new Error("Please select a file first.");
        }

        const password =
            this.elements["aes-password"].value;

        if (!Validation.isValidLength(password, 12, 128)) {

            throw new Error(
                "Password must contain between 12 and 128 characters."
            );

        }

        if (this.mode === "encrypt") {

            const confirmation =
                this.elements["aes-confirm-password"].value;

            if (password !== confirmation) {

                throw new Error(
                    "Password and confirmation do not match."
                );

            }

        }

        return password;

    }


    /* =====================================================
       09. EXECUTE OPERATION
    ====================================================== */

    async executeOperation() {

        if (this.processing) return;

        this.clearError();

        this.clearResult();

        try {

            const password = this.validateInputs();

            this.setProcessing(true);

            const startTime = performance.now();

            this.showProcessing();

            let result;

            if (this.mode === "encrypt") {

                this.setProgress(
                    10,
                    "READING FILE"
                );

                this.updateProcessingMessage(
                    "Reading original file data..."
                );

                result = await AESEncryption.encryptFile(
                    this.selectedFile,
                    password
                );

                result.blob = new Blob(
                    [result.data],
                    { type: "application/octet-stream" }
                );

            } else {

                this.setProgress(
                    10,
                    "READING PACKAGE"
                );

                this.updateProcessingMessage(
                    "Inspecting encrypted package..."
                );

                result = await AESDecryption.decryptFile(
                    this.selectedFile,
                    password
                );

                result.blob = new Blob(
                    [result.file],
                    { type: result.mimeType }
                );

            }

            const elapsed =
                ((performance.now() - startTime) / 1000).toFixed(2);

            this.setProgress(100, "COMPLETED");

            this.elements["aes-processing-time"].textContent =
                `${elapsed} SECONDS`;

            this.result = {

                blob: result.blob,

                filename: result.filename,

                size: result.blob.size,

                mode: this.mode

            };

            this.showSuccess(this.result);

        } catch (error) {

            this.showError(error);

            this.clearResult();

        } finally {

            this.setProcessing(false);

        }

    }


    /* =====================================================
       10. PROCESSING INTERFACE
    ====================================================== */

    setProcessing(status) {

        this.processing = status;

        const button = this.elements["aes-execute"];

        button.disabled = status;

        button.classList.toggle("is-processing", status);

        button.querySelector("#aes-execute-label").textContent =
            status
                ? "PROCESSING..."
                : this.mode === "encrypt"
                    ? "ENCRYPT FILE"
                    : "DECRYPT FILE";

        this.elements["aes-file-dropzone"].style.pointerEvents =
            status ? "none" : "";

    }


    showProcessing() {

        const section =
            this.elements["aes-processing-section"];

        section.hidden = false;

        this.elements["aes-processing-message"].textContent =
            this.mode === "encrypt"
                ? "Preparing AES-256-GCM encryption..."
                : "Preparing authenticated decryption...";

        this.setProgress(5, "INITIALIZING");

    }


    updateProcessingMessage(message) {

        this.elements["aes-processing-message"].textContent =
            message;

    }


    setProgress(value, stage) {

        const progress = Math.max(
            0,
            Math.min(100, value)
        );

        this.elements["aes-processing-percent"].textContent =
            `${progress}%`;

        this.elements["aes-progress-fill"].style.width =
            `${progress}%`;

        this.elements["aes-processing-stage"].textContent =
            stage;

        this.elements["aes-processing-status"].textContent =
            stage;

    }


    /* =====================================================
       11. RESULT DISPLAY
    ====================================================== */

    showSuccess(result) {

        this.elements["aes-processing-section"].hidden = true;

        const section = this.elements["aes-result-section"];

        section.hidden = false;

        section.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });

        const encrypted = this.mode === "encrypt";

        this.elements["aes-result-icon"].textContent = "✓";

        this.elements["aes-result-title"].textContent =
            encrypted
                ? "ENCRYPTION SUCCESSFUL"
                : "DECRYPTION SUCCESSFUL";

        this.elements["aes-result-description"].textContent =
            encrypted
                ? "Your original file has been securely encrypted using AES-256-GCM."
                : "Your original file has been successfully recovered and authenticated.";

        this.elements["aes-result-filename"].textContent =
            result.filename;

        this.elements["aes-result-size"].textContent =
            FileHandler.formatSize(result.size);

        this.elements["aes-result-status"].textContent =
            "OPERATION SUCCESSFUL";

        this.elements["aes-result-status"].className =
            "aes-result-success";

    }


    clearResult() {

        this.result = null;

        this.elements["aes-result-section"].hidden = true;

        this.elements["aes-processing-section"].hidden = true;

    }


    /* =====================================================
       12. DOWNLOAD
    ====================================================== */

    downloadResult() {

        if (!this.result?.blob) {

            this.showError(
                new Error("No generated file is available.")
            );

            return;

        }

        try {

            Download.blob(
                this.result.blob,
                this.result.filename
            );

        } catch (error) {

            this.showError(error);

        }

    }


    /* =====================================================
       13. ERROR HANDLING
    ====================================================== */

    showError(error) {

        const details = ErrorHandler.handle(
            error,
            "AES APPLICATION"
        );

        const element =
            this.elements["aes-error-message"];

        ErrorHandler.display(error, element);

        element.textContent =
            `ERROR // ${details.message}`;

        element.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });

    }


    clearError() {

        ErrorHandler.clear(
            this.elements["aes-error-message"]
        );

    }

}


/* =========================================================
   14. APPLICATION STARTUP
========================================================= */

function initializeAESApplication() {

    if (!document.getElementById("aes-execute")) {
        return;
    }

    if (window.cipherAESApplication) {
        return;
    }

    window.cipherAESApplication = new AESApplication();

}


// Start only after the page DOM is ready.
if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeAESApplication,
        { once: true }
    );

} else {

    initializeAESApplication();

}
