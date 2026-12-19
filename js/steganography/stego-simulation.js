
/**
 * =========================================================
 * CIPHER OS — STEGANOGRAPHY SIMULATION CONTROLLER
 *
 * File: js/steganography/stego-simulation.js
 *
 * Page: Steganography / How It Works
 *
 * Dependencies:
 * - stego-engine.js
 * - lsb-encoder.js
 * - pixel-manager.js
 * - capacity-calculator.js
 * - payload-format.js
 *
 * Main responsibilities:
 * - Initialize the simulation.
 * - Connect the UI with the algorithm engine.
 * - Display the step-by-step LSB process.
 * - Execute actual encoding and extraction.
 * - Verify the recovered message.
 * =========================================================
 */

import { StegoEngine } from "./stego-engine.js";

import { PixelManager } from "./pixel-manager.js";

import { CapacityCalculator } from "./capacity-calculator.js";

import { PayloadFormat } from "./payload-format.js";


class StegoSimulation {

    constructor() {

        this.engine = new StegoEngine();

        this.pixelManager = new PixelManager();

        this.step = 0;

        this.bitIndex = 0;

        this.maxVisibleBits = 24;

        this.secretMessage = "HELLO CIPHER OS";

        this.encodedPixels = null;

        this.isEncoded = false;

        this.isInitialized = false;

        this.elements = {};

    }


    /* =====================================================
       01. INITIALIZATION
    ====================================================== */

    async init() {

        if (this.isInitialized) return;

        this.cacheElements();

        if (!this.elements.workspace) {
            console.error(
                "[CIPHER OS] Steganography workspace not found."
            );
            return;
        }

        try {

            // Initialize WebAssembly or fallback engine.
            await this.engine.initialize();

            // Generate the initial sample image.
            this.pixelManager.createSampleImage();

            // Attach event listeners.
            this.bindEvents();

            // Initialize the UI.
            this.renderInitialState();

            this.isInitialized = true;

            console.info(
                `[CIPHER OS] Steganography simulation ready. Backend: ${this.engine.getBackend()}`
            );

        } catch (error) {

            console.error(
                "[CIPHER OS] Simulation initialization failed:",
                error
            );

            this.setOutputStatus(
                "SIMULATION INITIALIZATION FAILED",
                false
            );

        }
    }


    /* =====================================================
       02. DOM ELEMENT CACHE
    ====================================================== */

    cacheElements() {

        const ids = [

            "stego-simulation",

            "stego-cover-canvas",
            "stego-output-canvas",

            "stego-image-input",

            "stego-image-width",
            "stego-image-height",
            "stego-image-format",

            "stego-secret-message",
            "stego-character-count",

            "stego-binary-output",
            "stego-binary-size",

            "stego-pixel-coordinate",

            "stego-red-value",
            "stego-green-value",
            "stego-blue-value",

            "stego-red-binary",
            "stego-green-binary",
            "stego-blue-binary",

            "stego-original-bits",
            "stego-modified-bits",
            "stego-bit-explanation",

            "stego-previous-step",
            "stego-next-step",

            "stego-step-progress-fill",
            "stego-step-label",
            "stego-step-description",

            "stego-run-encoding",
            "stego-reset-simulation",

            "stego-output-status",
            "stego-output-message-size",
            "stego-output-pixels",
            "stego-output-capacity",

            "stego-image-placeholder"

        ];

        for (const id of ids) {

            this.elements[id] =
                document.getElementById(id);

        }

        this.elements.workspace =
            document.getElementById("stego-simulation");

    }


    /* =====================================================
       03. EVENT LISTENERS
    ====================================================== */

    bindEvents() {

        const el = this.elements;


        // Secret message changes.
        el["stego-secret-message"].addEventListener(
            "input",
            () => this.handleMessageChange()
        );


        // Image upload.
        el["stego-image-input"].addEventListener(
            "change",
            event => this.handleImageUpload(event)
        );


        // Previous simulation step.
        el["stego-previous-step"].addEventListener(
            "click",
            () => this.previousStep()
        );


        // Next simulation step.
        el["stego-next-step"].addEventListener(
            "click",
            () => this.nextStep()
        );


        // Execute real LSB encoding.
        el["stego-run-encoding"].addEventListener(
            "click",
            () => this.executeEncoding()
        );


        // Reset simulation.
        el["stego-reset-simulation"].addEventListener(
            "click",
            () => this.resetSimulation()
        );

    }


    /* =====================================================
       04. INITIAL UI RENDERING
    ====================================================== */

    renderInitialState() {

        const el = this.elements;

        // Render the original sample image.
        this.renderCoverImage();

        // Initially show the original image as output.
        this.renderOutputImage(
            this.pixelManager.getOriginalImageData()
        );

        // Read initial message.
        this.secretMessage =
            el["stego-secret-message"].value;

        // Display image information.
        this.updateImageInformation();

        // Display message binary.
        this.updateMessageInformation();

        // Calculate capacity.
        this.updateCapacityInformation();

        // Display first simulation stage.
        this.renderStep();

    }


    /* =====================================================
       05. IMAGE RENDERING
    ====================================================== */

    renderCoverImage() {

        this.pixelManager.renderImage(

            this.elements["stego-cover-canvas"],

            this.pixelManager.getOriginalImageData()

        );

    }


    renderOutputImage(imageData) {

        this.pixelManager.renderImage(

            this.elements["stego-output-canvas"],

            imageData

        );

    }


    /* =====================================================
       06. IMAGE INFORMATION
    ====================================================== */

    updateImageInformation() {

        const dimensions =
            this.pixelManager.getDimensions();

        this.elements["stego-image-width"].textContent =
            `${dimensions.width} PX`;

        this.elements["stego-image-height"].textContent =
            `${dimensions.height} PX`;

        this.elements["stego-image-format"].textContent =
            "RGBA";

    }


    /* =====================================================
       07. MESSAGE INFORMATION
    ====================================================== */

    handleMessageChange() {

        this.secretMessage =
            this.elements["stego-secret-message"].value;

        // New message means the old encoded result is stale.
        this.invalidateEncodedResult();

        this.updateMessageInformation();

        this.updateCapacityInformation();

        this.step = 0;
        this.bitIndex = 0;

        this.renderStep();

    }


    updateMessageInformation() {

        const messageBytes =
            PayloadFormat.textToBytes(this.secretMessage);

        const binary =
            PayloadFormat.getMessageBinary(this.secretMessage);

        this.elements["stego-character-count"].textContent =
            `${this.secretMessage.length} / 500`;

        this.elements["stego-binary-size"].textContent =
            `${binary.length} BITS`;

        // Display a readable binary preview.
        const groups = binary.match(/.{1,8}/g) || [];

        this.elements["stego-binary-output"].textContent =
            groups.join(" ");

        this.elements["stego-output-message-size"].textContent =
            `${messageBytes.length} B`;

    }


    /* =====================================================
       08. CAPACITY INFORMATION
    ====================================================== */

    updateCapacityInformation() {

        const dimensions =
            this.pixelManager.getDimensions();

        const messageBytes =
            PayloadFormat.textToBytes(this.secretMessage);

        const statistics =
            CapacityCalculator.getStatistics(

                dimensions.width,

                dimensions.height,

                messageBytes.length

            );

        this.elements["stego-output-capacity"].textContent =
            `${statistics.maximumMessageBytes} B`;

        const button =
            this.elements["stego-run-encoding"];

        const fits =
            statistics.canEncode &&
            messageBytes.length > 0;

        button.disabled = !fits;

        if (!fits && messageBytes.length > 0) {

            this.setOutputStatus(
                "MESSAGE EXCEEDS IMAGE CAPACITY",
                false
            );

        } else if (messageBytes.length === 0) {

            this.setOutputStatus(
                "ENTER A SECRET MESSAGE",
                false
            );

        } else if (!this.isEncoded) {

            this.setOutputStatus(
                "WAITING FOR ENCODING",
                false
            );

        }

        return statistics;

    }


    /* =====================================================
       09. IMAGE UPLOAD
    ====================================================== */

    async handleImageUpload(event) {

        const file = event.target.files?.[0];

        if (!file) return;

        try {

            await this.pixelManager.loadImage(file);

            // Invalidate previous output.
            this.invalidateEncodedResult();

            // Reset navigation.
            this.step = 0;
            this.bitIndex = 0;

            // Render the newly selected image.
            this.renderCoverImage();

            this.renderOutputImage(
                this.pixelManager.getOriginalImageData()
            );

            // Refresh information.
            this.updateImageInformation();

            this.updateCapacityInformation();

            this.renderStep();

            console.info(
                "[CIPHER OS] Image loaded:",
                file.name
            );

        } catch (error) {

            console.error(
                "[CIPHER OS] Image upload failed:",
                error
            );

            this.setOutputStatus(
                error.message || "IMAGE UPLOAD FAILED",
                false
            );

        } finally {

            // Allow selecting the same file again.
            event.target.value = "";

        }
    }


    /* =====================================================
       10. SIMULATION NAVIGATION
    ====================================================== */

    nextStep() {

        if (this.step < 2) {

            this.step++;

            this.renderStep();

            return;
        }

        if (this.step === 2) {

            if (this.bitIndex < this.getMaximumBitIndex()) {

                this.bitIndex++;

            } else {

                this.step = 3;

            }

            this.renderStep();

            return;
        }

        // Restart navigation after the final stage.
        if (this.step === 3) {

            this.step = 0;
            this.bitIndex = 0;

            this.renderStep();

        }

    }


    previousStep() {

        if (this.step === 3) {

            this.step = 2;

            this.bitIndex = this.getMaximumBitIndex();

        } else if (this.step === 2) {

            if (this.bitIndex > 0) {

                this.bitIndex--;

            } else {

                this.step = 1;

            }

        } else if (this.step > 0) {

            this.step--;

        }

        this.renderStep();

    }


    getMaximumBitIndex() {

        const payload = PayloadFormat.createPayload(
            this.secretMessage
        );

        return Math.min(
            payload.length * 8 - 1,
            this.maxVisibleBits - 1
        );

    }


    /* =====================================================
       11. RENDER CURRENT SIMULATION STEP
    ====================================================== */

    renderStep() {

        const stages = [

            {
                label: "STEP 01",
                description: "Inspecting image pixels"
            },

            {
                label: "STEP 02",
                description: "Converting message into binary"
            },

            {
                label: "STEP 03",
                description: "Replacing least significant bits"
            },

            {
                label: "STEP 04",
                description: "Completing the encoding process"
            }

        ];

        const current = stages[this.step];

        const progress =
            ((this.step + 1) / stages.length) * 100;

        this.elements["stego-step-progress-fill"]
            .style.width = `${progress}%`;

        this.elements["stego-step-label"].textContent =
            current.label;

        this.elements["stego-step-description"].textContent =
            current.description;

        // Activate the correct pipeline stage.
        document.querySelectorAll(
            ".stego-pipeline-step"
        ).forEach((element, index) => {

            element.classList.toggle(
                "active",
                index === this.step
            );

        });

        // Highlight the corresponding explanation.
        document.querySelectorAll(
            ".stego-explanation-card"
        ).forEach((element, index) => {

            element.classList.toggle(
                "active",
                index === this.step
            );

        });

        this.elements["stego-previous-step"].disabled =
            this.step === 0 && this.bitIndex === 0;

        this.elements["stego-next-step"].textContent =
            this.step === 3
                ? "RESTART"
                : this.step === 2
                    ? "NEXT BIT >"
                    : "NEXT STEP >";

        this.updatePixelVisualization();

    }


    /* =====================================================
       12. PIXEL VISUALIZATION
    ====================================================== */

    updatePixelVisualization() {

        const payload = PayloadFormat.createPayload(
            this.secretMessage
        );

        const payloadBinary =
            PayloadFormat.bytesToBinary(payload);

        const safeBitIndex = Math.min(
            this.bitIndex,
            payloadBinary.length - 1
        );

        const bit = Number(
            payloadBinary[safeBitIndex]
        );

        // Every three bits occupy one pixel's RGB channels.
        const pixelNumber =
            Math.floor(safeBitIndex / 3);

        const channelIndex =
            safeBitIndex % 3;

        const dimensions =
            this.pixelManager.getDimensions();

        const x =
            pixelNumber % dimensions.width;

        const y =
            Math.floor(pixelNumber / dimensions.width);

        const pixel = this.pixelManager.getPixel(x, y);

        const channelNames = [
            "red",
            "green",
            "blue"
        ];

        const selectedChannel =
            channelNames[channelIndex];

        const values = [
            pixel.red,
            pixel.green,
            pixel.blue
        ];

        // Display pixel coordinates.
        this.elements["stego-pixel-coordinate"].textContent =
            `X: ${x} / Y: ${y}`;

        // Display RGB decimal values.
        this.elements["stego-red-value"].textContent =
            pixel.red;

        this.elements["stego-green-value"].textContent =
            pixel.green;

        this.elements["stego-blue-value"].textContent =
            pixel.blue;

        // Display RGB binary values.
        this.elements["stego-red-binary"].textContent =
            this.pixelManager.toBinary(pixel.red);

        this.elements["stego-green-binary"].textContent =
            this.pixelManager.toBinary(pixel.green);

        this.elements["stego-blue-binary"].textContent =
            this.pixelManager.toBinary(pixel.blue);

        // Determine the selected channel.
        const originalValue =
            values[channelIndex];

        const originalBinary =
            this.pixelManager.toBinary(originalValue);

        const modifiedValue =
            (originalValue & 0xFE) | bit;

        const modifiedBinary =
            this.pixelManager.toBinary(modifiedValue);

        // Show original channel bits.
        this.elements["stego-original-bits"].innerHTML =
            this.formatBits(originalBinary);

        // Only show actual replacement during stage 3.
        const showModified = this.step >= 2;

        this.elements["stego-modified-bits"].innerHTML =
            this.formatBits(
                showModified
                    ? modifiedBinary
                    : originalBinary
            );

        // Explain the current operation.
        const channelLabel =
            selectedChannel.toUpperCase();

        if (this.step === 0) {

            this.elements["stego-bit-explanation"].textContent =
                "Step 1: Inspect the RGB channels of the selected image pixel.";

        } else if (this.step === 1) {

            this.elements["stego-bit-explanation"].textContent =
                `Step 2: The secret message is converted into binary. Payload bit ${safeBitIndex + 1} is ${bit}.`;

        } else if (this.step === 2) {

            this.elements["stego-bit-explanation"].textContent =
                `Step 3: Payload bit ${bit} replaces the ${channelLabel} channel's LSB. ${originalValue} becomes ${modifiedValue}.`;

        } else {

            this.elements["stego-bit-explanation"].textContent =
                "Step 4: The embedding process is complete. The hidden message can now be extracted.";

        }

    }


    /**
     * Safely build the visual representation of eight bits.
     *
     * Only the final bit receives the highlight.
     */
    formatBits(binary) {

        return Array.from(binary).map((bit, index) => {

            if (index === 7) {

                return `<b>${bit}</b>`;

            }

            return `<span>${bit}</span>`;

        }).join("");

    }


    /* =====================================================
       13. EXECUTE ACTUAL ENCODING
    ====================================================== */

    async executeEncoding() {

        const button =
            this.elements["stego-run-encoding"];

        if (button.disabled) return;

        button.disabled = true;

        button.querySelector("span:first-child").textContent =
            "PROCESSING...";

        try {

            const dimensions =
                this.pixelManager.getDimensions();

            const originalPixels =
                this.pixelManager.getOriginalPixels();

            const messageBytes =
                PayloadFormat.textToBytes(this.secretMessage);

            // Validate capacity before encoding.
            const canEncode = await this.engine.canEncode(

                dimensions.width,

                dimensions.height,

                messageBytes.length

            );

            if (!canEncode) {

                throw new Error(
                    "The message exceeds image capacity."
                );
            }


            // Execute actual LSB encoding.
            const encoded = await this.engine.encode(

                originalPixels,

                dimensions.width,

                dimensions.height,

                this.secretMessage

            );


            // Store the resulting pixel buffer.
            this.encodedPixels = encoded;

            const modifiedImageData =
                this.pixelManager.setModifiedPixels(encoded);


            // Display the resulting image.
            this.renderOutputImage(modifiedImageData);


            // Count modified pixels.
            const modifiedCount =
                this.countModifiedPixels(
                    originalPixels,
                    encoded
                );


            // Verify by extracting the message.
            const extractedMessage =
                await this.engine.decode(

                    encoded,

                    dimensions.width,

                    dimensions.height

                );


            if (extractedMessage !== this.secretMessage) {

                throw new Error(
                    "Message verification failed."
                );
            }


            // Update statistics.
            this.elements["stego-output-pixels"].textContent =
                modifiedCount;

            this.elements["stego-output-message-size"].textContent =
                `${messageBytes.length} B`;

            // Mark the simulation as completed.
            this.isEncoded = true;

            this.step = 3;

            this.renderStep();

            this.setOutputStatus(
                `ENCODING SUCCESSFUL // ${this.engine.getBackend().toUpperCase()}`,
                true
            );

            console.info(
                "[CIPHER OS] LSB encoding successful."
            );

            console.info(
                "[CIPHER OS] Extracted message:",
                extractedMessage
            );

        } catch (error) {

            console.error(
                "[CIPHER OS] Encoding failed:",
                error
            );

            this.setOutputStatus(
                error.message || "ENCODING FAILED",
                false
            );

        } finally {

            button.querySelector("span:first-child").textContent =
                "EXECUTE LSB ENCODING";

            this.updateCapacityInformation();

            // Do not leave the button enabled if the
            // message is empty or exceeds image capacity.
        }

    }


    /* =====================================================
       14. MODIFIED PIXEL COUNT
    ====================================================== */

    countModifiedPixels(original, modified) {

        let count = 0;

        const totalPixels =
            this.pixelManager.width *
            this.pixelManager.height;

        for (let pixel = 0; pixel < totalPixels; pixel++) {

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


    /* =====================================================
       15. OUTPUT STATUS
    ====================================================== */

    setOutputStatus(message, success = false) {

        const element =
            this.elements["stego-output-status"];

        if (!element) return;

        const dot =
            element.querySelector(
                ".stego-output-status-dot"
            );

        element.classList.toggle(
            "success",
            success
        );

        // Keep the existing status indicator element.
        element.textContent = "";

        if (dot) {
            element.appendChild(dot);
        } else {

            const newDot = document.createElement("span");

            newDot.className =
                "stego-output-status-dot";

            element.appendChild(newDot);

        }

        element.appendChild(
            document.createTextNode(message)
        );

    }


    /* =====================================================
       16. INVALIDATE OLD OUTPUT
    ====================================================== */

    invalidateEncodedResult() {

        this.encodedPixels = null;

        this.isEncoded = false;

        this.pixelManager.reset();

        if (this.pixelManager.originalImageData) {

            this.renderOutputImage(
                this.pixelManager.getOriginalImageData()
            );

        }

        this.elements["stego-output-pixels"].textContent =
            "0";

        this.setOutputStatus(
            "WAITING FOR ENCODING",
            false
        );

    }


    /* =====================================================
       17. RESET SIMULATION
    ====================================================== */

    resetSimulation() {

        // Restore the original image.
        this.pixelManager.reset();

        // Restore the default message.
        this.secretMessage = "HELLO CIPHER OS";

        this.elements["stego-secret-message"].value =
            this.secretMessage;

        // Reset navigation.
        this.step = 0;

        this.bitIndex = 0;

        // Clear encoded data.
        this.encodedPixels = null;

        this.isEncoded = false;

        // Restore both previews.
        this.renderCoverImage();

        this.renderOutputImage(
            this.pixelManager.getOriginalImageData()
        );

        // Reset statistics.
        this.elements["stego-output-pixels"].textContent =
            "0";

        // Refresh interface.
        this.updateImageInformation();

        this.updateMessageInformation();

        this.updateCapacityInformation();

        this.renderStep();

        this.setOutputStatus(
            "WAITING FOR ENCODING",
            false
        );

    }

}


/* =========================================================
   18. START SIMULATION
========================================================= */

// The module script runs after HTML parsing.
// Start immediately when the workspace is available.

const simulation = new StegoSimulation();

simulation.init();


// Expose a read-only reference for browser debugging.
// The simulation itself remains controlled by this module.
globalThis.CipherOS =
    globalThis.CipherOS || {};

globalThis.CipherOS.stegoSimulation =
    simulation;


