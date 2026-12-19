
/**
 * =========================================================
 * CIPHER OS — STEGANOGRAPHY APPLICATION CONTROLLER
 *
 * File: js/steganography/stego-ui.js
 * Page: 04 — Steganography Application
 *
 * Responsibilities:
 *
 * 1. Initialize the steganography engine.
 * 2. Handle image uploads.
 * 3. Display image previews.
 * 4. Calculate image capacity.
 * 5. Execute LSB encoding.
 * 6. Execute LSB decoding.
 * 7. Generate downloadable PNG images.
 * 8. Handle clipboard operations.
 * 9. Manage application errors and status messages.
 *
 * Dependencies:
 *
 * - StegoEngine
 * - PixelManager
 * - CapacityCalculator
 * - PayloadFormat
 * - FileHandler
 * - Download
 *
 * All operations run locally in the browser.
 * No uploaded image or secret message is transmitted.
 * =========================================================
 */

import { StegoEngine } from "./stego-engine.js";

import { PixelManager } from "./pixel-manager.js";

import { CapacityCalculator } from "./capacity-calculator.js";

import { PayloadFormat } from "./payload-format.js";

import { FileHandler } from "../shared/file-handler.js";

import { Download } from "../shared/download.js";


/* =========================================================
   01. APPLICATION CLASS
========================================================= */

class SteganographyApplication {

    constructor() {

        // Independent image managers.
        // This prevents encode and decode operations
        // from overwriting each other's image data.

        this.encodePixelManager = new PixelManager();

        this.decodePixelManager = new PixelManager();


        // Central encoding/decoding engine.

        this.engine = new StegoEngine();


        // Current selected files.

        this.encodeFile = null;

        this.decodeFile = null;


        // Image object URLs.

        this.encodeObjectURL = null;

        this.decodeObjectURL = null;


        // Generated output.

        this.outputBlob = null;

        this.outputFileName = null;


        // Cached DOM elements.

        this.elements = {};


        // Prevent duplicate initialization.

        this.initialized = false;

    }


    /* =====================================================
       02. INITIALIZATION
    ====================================================== */

    async init() {

        if (this.initialized) return;

        this.initialized = true;

        this.cacheElements();

        this.attachEventListeners();

        this.updateMessageCount();

        this.updateEncodeAvailability();

        this.setStatus(
            "encode",
            "WAITING FOR INPUT"
        );

        this.setStatus(
            "decode",
            "WAITING FOR INPUT"
        );


        // Initialize WASM asynchronously.

        this.updateEngineStatus("INITIALIZING...");

        await this.engine.initialize();

        if (this.engine.getBackend() === "wasm") {

            this.updateEngineStatus("C++ / WASM ACTIVE");

        } else {

            this.updateEngineStatus("JAVASCRIPT FALLBACK");

        }


        console.info(
            "[CIPHER OS] Steganography application initialized."
        );

        console.info(
            "[CIPHER OS] Active backend:",
            this.engine.getBackend()
        );

    }


    /* =====================================================
       03. DOM ELEMENT CACHE
    ====================================================== */

    cacheElements() {

        const ids = [

            // Engine
            "stego-engine-status",

            // Tabs
            "stego-encode-panel",
            "stego-decode-panel",

            // Encoding
            "stego-encode-file",
            "stego-encode-dropzone",
            "stego-encode-preview",
            "stego-encode-image",
            "stego-encode-name",
            "stego-encode-dimensions",
            "stego-encode-placeholder",
            "stego-encode-remove",

            // Message
            "stego-secret-message",
            "stego-message-count",

            // Capacity
            "stego-capacity-value",
            "stego-capacity-fill",
            "stego-capacity-used",
            "stego-capacity-percent",
            "stego-stat-dimensions",
            "stego-stat-pixels",

            // Encoding actions
            "stego-encode-button",
            "stego-encode-status",

            // Encoding result
            "stego-encode-result",
            "stego-result-image",
            "stego-result-filename",
            "stego-result-size",
            "stego-result-pixels",
            "stego-result-backend",
            "stego-download-button",

            // Decoding
            "stego-decode-file",
            "stego-decode-dropzone",
            "stego-decode-preview",
            "stego-decode-image",
            "stego-decode-name",
            "stego-decode-dimensions",
            "stego-decode-placeholder",
            "stego-decode-remove",

            // Decoding actions
            "stego-decode-button",
            "stego-decode-status",

            // Decoding result
            "stego-decode-result",
            "stego-extracted-text",
            "stego-extracted-count",
            "stego-copy-message",

            // Errors
            "stego-app-error"

        ];


        for (const id of ids) {

            this.elements[id] =
                document.getElementById(id);

        }

    }


    /* =====================================================
       04. EVENT LISTENERS
    ====================================================== */

    attachEventListeners() {

        const el = this.elements;


        // -------------------------------------------------
        // OPERATION TABS
        // -------------------------------------------------

        document.querySelectorAll("[data-stego-tab]")
            .forEach(button => {

                button.addEventListener("click", () => {

                    this.switchTab(
                        button.dataset.stegoTab
                    );

                });

            });


        // -------------------------------------------------
        // IMAGE INPUTS
        // -------------------------------------------------

        el["stego-encode-file"].addEventListener(
            "change",
            event => {

                const file = event.target.files?.[0];

                if (file) {
                    this.loadEncodeImage(file);
                }

            }
        );


        el["stego-decode-file"].addEventListener(
            "change",
            event => {

                const file = event.target.files?.[0];

                if (file) {
                    this.loadDecodeImage(file);
                }

            }
        );


        // -------------------------------------------------
        // IMAGE REMOVAL
        // -------------------------------------------------

        el["stego-encode-remove"].addEventListener(
            "click",
            () => this.removeEncodeImage()
        );


        el["stego-decode-remove"].addEventListener(
            "click",
            () => this.removeDecodeImage()
        );


        // -------------------------------------------------
        // MESSAGE INPUT
        // -------------------------------------------------

        el["stego-secret-message"].addEventListener(
            "input",
            () => {

                this.updateMessageCount();

                this.updateCapacity();

                this.updateEncodeAvailability();

                this.hideEncodeResult();

            }
        );


        // -------------------------------------------------
        // ENCODING
        // -------------------------------------------------

        el["stego-encode-button"].addEventListener(
            "click",
            () => this.executeEncoding()
        );


        el["stego-download-button"].addEventListener(
            "click",
            () => this.downloadOutput()
        );


        // -------------------------------------------------
        // DECODING
        // -------------------------------------------------

        el["stego-decode-button"].addEventListener(
            "click",
            () => this.executeDecoding()
        );


        // -------------------------------------------------
        // CLIPBOARD
        // -------------------------------------------------

        el["stego-copy-message"].addEventListener(
            "click",
            () => this.copyExtractedMessage()
        );


        // -------------------------------------------------
        // DRAG AND DROP
        // -------------------------------------------------

        this.attachDropZone(
            el["stego-encode-dropzone"],
            file => this.loadEncodeImage(file)
        );


        this.attachDropZone(
            el["stego-decode-dropzone"],
            file => this.loadDecodeImage(file)
        );


    }


    /* =====================================================
       05. OPERATION SWITCHING
    ====================================================== */

    switchTab(operation) {

        const validOperations = [
            "encode",
            "decode"
        ];

        if (!validOperations.includes(operation)) return;


        document.querySelectorAll("[data-stego-tab]")
            .forEach(button => {

                button.classList.toggle(
                    "active",
                    button.dataset.stegoTab === operation
                );

            });


        this.elements["stego-encode-panel"]
            .classList.toggle(
                "active",
                operation === "encode"
            );


        this.elements["stego-decode-panel"]
            .classList.toggle(
                "active",
                operation === "decode"
            );


        this.clearError();

    }


    /* =====================================================
       06. DRAG AND DROP
    ====================================================== */

    attachDropZone(element, callback) {

        if (!element) return;

        element.addEventListener("dragover", event => {

            event.preventDefault();

            element.classList.add("drag-active");

        });


        element.addEventListener("dragleave", () => {

            element.classList.remove("drag-active");

        });


        element.addEventListener("drop", event => {

            event.preventDefault();

            element.classList.remove("drag-active");

            const file = event.dataTransfer?.files?.[0];

            if (file) {
                callback(file);
            }

        });

    }


    /* =====================================================
       07. IMAGE VALIDATION
    ====================================================== */

    validateImageFile(file) {

        FileHandler.validate(
            file,
            15 * 1024 * 1024
        );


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

        return true;

    }


    /* =====================================================
       08. ENCODING IMAGE UPLOAD
    ====================================================== */

    async loadEncodeImage(file) {

        this.clearError();

        try {

            this.validateImageFile(file);


            // Load original image and extract pixels.

            await this.encodePixelManager.loadImage(file);


            this.encodeFile = file;


            // Replace old preview URL.

            this.revokeObjectURL(
                this.encodeObjectURL
            );


            this.encodeObjectURL =
                URL.createObjectURL(file);


            const dimensions =
                this.encodePixelManager.getDimensions();


            this.elements["stego-encode-image"].src =
                this.encodeObjectURL;


            this.elements["stego-encode-name"].textContent =
                file.name;


            this.elements["stego-encode-dimensions"].textContent =
                `${dimensions.width} × ${dimensions.height} pixels`;


            this.elements["stego-encode-preview"].hidden = false;

            this.elements["stego-encode-placeholder"].hidden = true;


            this.updateCapacity();

            this.updateEncodeAvailability();

            this.hideEncodeResult();


            this.setStatus(
                "encode",
                "IMAGE LOADED SUCCESSFULLY"
            );


        } catch (error) {

            this.handleError(error);

            this.resetEncodeFileInput();

        }

    }


    /* =====================================================
       09. DECODING IMAGE UPLOAD
    ====================================================== */

    async loadDecodeImage(file) {

        this.clearError();

        try {

            this.validateImageFile(file);


            await this.decodePixelManager.loadImage(file);


            this.decodeFile = file;


            this.revokeObjectURL(
                this.decodeObjectURL
            );


            this.decodeObjectURL =
                URL.createObjectURL(file);


            const dimensions =
                this.decodePixelManager.getDimensions();


            this.elements["stego-decode-image"].src =
                this.decodeObjectURL;


            this.elements["stego-decode-name"].textContent =
                file.name;


            this.elements["stego-decode-dimensions"].textContent =
                `${dimensions.width} × ${dimensions.height} pixels`;


            this.elements["stego-decode-preview"].hidden = false;

            this.elements["stego-decode-placeholder"].hidden = true;


            this.elements["stego-decode-button"].disabled = false;


            this.hideDecodeResult();


            this.setStatus(
                "decode",
                "IMAGE READY FOR EXTRACTION"
            );


        } catch (error) {

            this.handleError(error);

            this.resetDecodeFileInput();

        }

    }


    /* =====================================================
       10. REMOVE IMAGES
    ====================================================== */

    removeEncodeImage() {

        this.encodeFile = null;

        this.encodePixelManager.reset();

        this.revokeObjectURL(this.encodeObjectURL);

        this.encodeObjectURL = null;


        this.elements["stego-encode-image"].removeAttribute("src");

        this.elements["stego-encode-preview"].hidden = true;

        this.elements["stego-encode-placeholder"].hidden = false;


        this.resetEncodeFileInput();

        this.updateCapacity();

        this.updateEncodeAvailability();

        this.hideEncodeResult();

        this.setStatus("encode", "WAITING FOR INPUT");

    }


    removeDecodeImage() {

        this.decodeFile = null;

        this.decodePixelManager.reset();

        this.revokeObjectURL(this.decodeObjectURL);

        this.decodeObjectURL = null;


        this.elements["stego-decode-image"].removeAttribute("src");

        this.elements["stego-decode-preview"].hidden = true;

        this.elements["stego-decode-placeholder"].hidden = false;


        this.resetDecodeFileInput();

        this.elements["stego-decode-button"].disabled = true;


        this.hideDecodeResult();

        this.setStatus("decode", "WAITING FOR INPUT");

    }


    resetEncodeFileInput() {

        this.elements["stego-encode-file"].value = "";

    }


    resetDecodeFileInput() {

        this.elements["stego-decode-file"].value = "";

    }


    revokeObjectURL(url) {

        if (url) {
            URL.revokeObjectURL(url);
        }

    }


    /* =====================================================
       11. LIVE MESSAGE COUNT
    ====================================================== */

    updateMessageCount() {

        const message =
            this.elements["stego-secret-message"].value;


        const bytes = PayloadFormat.textToBytes(message);

        this.elements["stego-message-count"].textContent =
            `${message.length} CHARACTERS · ${bytes.length} BYTES`;

    }


    /* =====================================================
       12. IMAGE CAPACITY
    ====================================================== */

    updateCapacity() {

        const el = this.elements;

        if (!this.encodeFile) {

            el["stego-capacity-value"].textContent = "0 B";

            el["stego-capacity-fill"].style.width = "0%";

            el["stego-capacity-used"].textContent = "0 B USED";

            el["stego-capacity-percent"].textContent = "0%";

            el["stego-stat-dimensions"].textContent = "--";

            el["stego-stat-pixels"].textContent = "--";

            return;

        }


        const dimensions =
            this.encodePixelManager.getDimensions();


        const message =
            el["stego-secret-message"].value;


        const messageBytes =
            PayloadFormat.textToBytes(message).length;


        const statistics =
            CapacityCalculator.getStatistics(
                dimensions.width,
                dimensions.height,
                messageBytes
            );


        const capacity =
            statistics.maximumMessageBytes;


        const usage =
            statistics.usagePercentage;


        el["stego-capacity-value"].textContent =
            this.formatBytes(capacity);


        el["stego-capacity-fill"].style.width =
            `${usage}%`;


        el["stego-capacity-used"].textContent =
            `${this.formatBytes(messageBytes)} USED`;


        el["stego-capacity-percent"].textContent =
            `${usage.toFixed(2)}%`;


        el["stego-stat-dimensions"].textContent =
            `${dimensions.width} × ${dimensions.height}`;


        el["stego-stat-pixels"].textContent =
            dimensions.pixels.toLocaleString();


    }


    /**
     * Format byte sizes for display.
     */
    formatBytes(bytes) {

        if (bytes < 1024) {
            return `${bytes} B`;
        }

        if (bytes < 1024 * 1024) {
            return `${(bytes / 1024).toFixed(2)} KB`;
        }

        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

    }


    /* =====================================================
       13. ENCODING VALIDATION
    ====================================================== */

    updateEncodeAvailability() {

        const message =
            this.elements["stego-secret-message"].value;


        const messageBytes =
            PayloadFormat.textToBytes(message).length;


        if (!this.encodeFile || message.length === 0) {

            this.elements["stego-encode-button"].disabled = true;

            return;

        }


        const dimensions =
            this.encodePixelManager.getDimensions();


        const canEncode =
            CapacityCalculator.canEncode(
                dimensions.width,
                dimensions.height,
                messageBytes
            );


        this.elements["stego-encode-button"].disabled =
            !canEncode;


        if (!canEncode) {

            this.setStatus(
                "encode",
                "MESSAGE EXCEEDS IMAGE CAPACITY"
            );

        } else {

            this.setStatus(
                "encode",
                "READY FOR ENCODING"
            );

        }

    }


    /* =====================================================
       14. EXECUTE ENCODING
    ====================================================== */

    async executeEncoding() {

        this.clearError();

        const el = this.elements;


        if (!this.encodeFile) {

            this.showError(
                "Please upload a cover image first."
            );

            return;

        }


        const message =
            el["stego-secret-message"].value;


        if (!message.length) {

            this.showError(
                "Please enter a secret message."
            );

            return;

        }


        const messageBytes =
            PayloadFormat.textToBytes(message).length;


        const dimensions =
            this.encodePixelManager.getDimensions();


        if (!CapacityCalculator.canEncode(
            dimensions.width,
            dimensions.height,
            messageBytes
        )) {

            this.showError(
                "Message exceeds available image capacity."
            );

            return;

        }


        el["stego-encode-button"].disabled = true;

        this.hideEncodeResult();


        try {

            this.setStatus(
                "encode",
                "ENCODING IN PROGRESS..."
            );


            // ---------------------------------------------
            // STEP 1: GET ORIGINAL IMAGE PIXELS
            // ---------------------------------------------

            const originalPixels =
                this.encodePixelManager.getOriginalPixels();


            // ---------------------------------------------
            // STEP 2: EXECUTE LSB ENCODING
            // ---------------------------------------------

            const modifiedPixels =
                await this.engine.encode(
                    originalPixels,
                    dimensions.width,
                    dimensions.height,
                    message
                );


            // ---------------------------------------------
            // STEP 3: COUNT MODIFIED PIXELS
            // ---------------------------------------------

            const modifiedCount =
                LSBEncoderCount(
                    originalPixels,
                    modifiedPixels,
                    dimensions.width,
                    dimensions.height
                );


            // ---------------------------------------------
            // STEP 4: UPDATE IMAGE DATA
            // ---------------------------------------------

            const modifiedImageData =
                this.encodePixelManager.setModifiedPixels(
                    modifiedPixels
                );


            // ---------------------------------------------
            // STEP 5: GENERATE PNG BLOB
            // ---------------------------------------------

            const canvas =
                document.createElement("canvas");


            this.encodePixelManager.renderImage(
                canvas,
                modifiedImageData
            );


            const blob = await new Promise((resolve, reject) => {

                canvas.toBlob(
                    result => {

                        if (result) {
                            resolve(result);
                        } else {
                            reject(
                                new Error("PNG generation failed.")
                            );
                        }

                    },
                    "image/png"
                );

            });


            // ---------------------------------------------
            // STEP 6: STORE DOWNLOAD RESULT
            // ---------------------------------------------

            this.outputBlob = blob;

            const originalName =
                this.encodeFile.name.replace(/\.[^.]+$/, "");

            this.outputFileName =
                `${originalName}-stego.png`;


            // ---------------------------------------------
            // STEP 7: DISPLAY RESULTS
            // ---------------------------------------------

            const outputURL =
                URL.createObjectURL(blob);


            this.elements["stego-result-image"].src =
                outputURL;


            // Keep the URL alive until another result
            // is generated or the page is unloaded.

            this.outputPreviewURL = outputURL;


            el["stego-result-filename"].textContent =
                this.outputFileName;


            el["stego-result-size"].textContent =
                this.formatBytes(messageBytes);


            el["stego-result-pixels"].textContent =
                modifiedCount.toLocaleString();


            el["stego-result-backend"].textContent =
                this.engine.getBackend().toUpperCase();


            el["stego-encode-result"].hidden = false;


            this.setStatus(
                "encode",
                "ENCODING COMPLETED SUCCESSFULLY"
            );


            console.info(
                "[CIPHER OS] Encoding completed.",
                {
                    messageBytes,
                    modifiedPixels: modifiedCount,
                    backend: this.engine.getBackend()
                }
            );


        } catch (error) {

            this.handleError(error);

            this.setStatus(
                "encode",
                "ENCODING FAILED"
            );

        } finally {

            el["stego-encode-button"].disabled = false;

            this.updateEncodeAvailability();

        }

    }


    /* =====================================================
       15. DOWNLOAD GENERATED IMAGE
    ====================================================== */

    downloadOutput() {

        if (!this.outputBlob || !this.outputFileName) {

            this.showError(
                "No generated image is available."
            );

            return;

        }


        try {

            Download.blob(
                this.outputBlob,
                this.outputFileName
            );


            this.setStatus(
                "encode",
                "PNG DOWNLOAD STARTED"
            );


        } catch (error) {

            this.handleError(error);

        }

    }


    /* =====================================================
       16. EXECUTE DECODING
    ====================================================== */

    async executeDecoding() {

        this.clearError();

        const el = this.elements;


        if (!this.decodeFile) {

            this.showError(
                "Please upload a steganographic image."
            );

            return;

        }


        el["stego-decode-button"].disabled = true;

        this.hideDecodeResult();


        try {

            this.setStatus(
                "decode",
                "SCANNING IMAGE..."
            );


            // ---------------------------------------------
            // STEP 1: GET IMAGE DATA
            // ---------------------------------------------

            const pixels =
                this.decodePixelManager.getOriginalPixels();


            const dimensions =
                this.decodePixelManager.getDimensions();


            // ---------------------------------------------
            // STEP 2: EXECUTE DECODING
            // ---------------------------------------------

            const extractedMessage =
                await this.engine.decode(
                    pixels,
                    dimensions.width,
                    dimensions.height
                );


            // ---------------------------------------------
            // STEP 3: DISPLAY RECOVERED MESSAGE
            // ---------------------------------------------

            el["stego-extracted-text"].textContent =
                extractedMessage;


            el["stego-extracted-count"].textContent =
                `${extractedMessage.length} CHARACTERS · ${
                    PayloadFormat.textToBytes(extractedMessage).length
                } BYTES`;


            el["stego-decode-result"].hidden = false;


            this.setStatus(
                "decode",
                "MESSAGE EXTRACTED SUCCESSFULLY"
            );


            console.info(
                "[CIPHER OS] Message extracted successfully."
            );


        } catch (error) {

            this.handleError(error);

            this.setStatus(
                "decode",
                "NO VALID PAYLOAD FOUND"
            );

        } finally {

            el["stego-decode-button"].disabled = false;

        }

    }


    /* =====================================================
       17. COPY EXTRACTED MESSAGE
    ====================================================== */

    async copyExtractedMessage() {

        const message =
            this.elements["stego-extracted-text"].textContent;


        try {

            await navigator.clipboard.writeText(message);


            this.elements["stego-copy-message"].textContent =
                "COPIED";


        } catch {

            // Fallback for environments where the Clipboard API
            // is unavailable or blocked.

            const temporary =
                document.createElement("textarea");


            temporary.value = message;

            temporary.style.position = "fixed";

            temporary.style.opacity = "0";


            document.body.appendChild(temporary);

            temporary.select();


            const copied =
                document.execCommand("copy");


            temporary.remove();


            if (!copied) {

                this.showError(
                    "Clipboard access is unavailable."
                );

                return;

            }


            this.elements["stego-copy-message"].textContent =
                "COPIED";

        }


        window.setTimeout(() => {

            this.elements["stego-copy-message"].textContent =
                "COPY MESSAGE";

        }, 1500);

    }


    /* =====================================================
       18. RESULT RESET
    ====================================================== */

    hideEncodeResult() {

        this.elements["stego-encode-result"].hidden = true;

        this.outputBlob = null;

        this.revokeObjectURL(this.outputPreviewURL);

        this.outputPreviewURL = null;

        this.elements["stego-result-image"].removeAttribute("src");

    }


    hideDecodeResult() {

        this.elements["stego-decode-result"].hidden = true;

        this.elements["stego-extracted-text"].textContent = "";

        this.elements["stego-extracted-count"].textContent =
            "0 CHARACTERS";

    }


    /* =====================================================
       19. STATUS MANAGEMENT
    ====================================================== */

    setStatus(operation, message) {

        const id =
            operation === "encode"
                ? "stego-encode-status"
                : "stego-decode-status";


        const element = this.elements[id];

        if (element) {

            element.textContent = message;

        }

    }


    updateEngineStatus(message) {

        this.elements["stego-engine-status"].textContent =
            message;

    }


    /* =====================================================
       20. ERROR MANAGEMENT
    ====================================================== */

    showError(message) {

        const errorElement =
            this.elements["stego-app-error"];


        errorElement.textContent = message;

        errorElement.hidden = false;

    }


    clearError() {

        const errorElement =
            this.elements["stego-app-error"];


        errorElement.textContent = "";

        errorElement.hidden = true;

    }


    handleError(error) {

        console.error(
            "[CIPHER OS] Steganography error:",
            error
        );


        this.showError(
            error?.message ||
            "An unexpected error occurred."
        );

    }


}


/* =========================================================
   21. PIXEL COMPARISON HELPER
========================================================= */

/**
 * Count the number of modified pixels.
 *
 * This helper avoids modifying the original image.
 */
function LSBEncoderCount(
    original,
    modified,
    width,
    height
) {

    let count = 0;

    for (let pixel = 0; pixel < width * height; pixel++) {

        const index = pixel * 4;

        if (
            original[index] !== modified[index] ||
            original[index + 1] !== modified[index + 1] ||
            original[index + 2] !== modified[index + 2]
        ) {

            count++;

        }

    }

    return count;

}


/* =========================================================
   22. START APPLICATION
========================================================= */

const application =
    new SteganographyApplication();


if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        () => application.init(),
        { once: true }
    );

} else {

    application.init();

}


/* =========================================================
   23. CLEANUP
========================================================= */

window.addEventListener("pagehide", () => {

    application.revokeObjectURL(
        application.encodeObjectURL
    );

    application.revokeObjectURL(
        application.decodeObjectURL
    );

    application.revokeObjectURL(
        application.outputPreviewURL
    );

});
