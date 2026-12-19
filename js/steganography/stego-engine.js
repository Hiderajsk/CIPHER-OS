
/**
 * CIPHER OS — Steganography Engine
 *
 * File: js/steganography/stego-engine.js
 *
 * Central interface between:
 * 1. C++ WebAssembly implementation.
 * 2. JavaScript LSB encoder.
 * 3. JavaScript LSB decoder.
 * 4. Capacity calculator.
 *
 * WASM is preferred. JavaScript is the fallback.
 */

import SteganographyModule from "../../wasm/steganography/steganography.js";

import { LSBEncoder } from "./lsb-encoder.js";
import { LSBDecoder } from "./lsb-decoder.js";
import { CapacityCalculator } from "./capacity-calculator.js";


export class StegoEngine {

    constructor() {

        this.module = null;

        this.initialized = false;

        this.initializationPromise = null;

        this.backend = "javascript";

    }


    /**
     * Initialize WebAssembly once.
     *
     * The initialization promise prevents multiple
     * simultaneous WASM instances from being created.
     */
    async initialize() {

        if (this.initialized) {
            return this;
        }

        if (this.initializationPromise) {
            return this.initializationPromise;
        }

        this.initializationPromise = (async () => {

            try {

                if (typeof SteganographyModule !== "function") {

                    throw new Error(
                        "WebAssembly factory is unavailable."
                    );

                }

                this.module = await SteganographyModule({

                    locateFile(path) {

                        if (path.endsWith(".wasm")) {

                            return new URL(
                                "../../wasm/steganography/steganography.wasm",
                                import.meta.url
                            ).href;

                        }

                        return path;

                    }

                });


                // Verify all required C++ exports.
                const requiredFunctions = [
                    "steganographyEncode",
                    "steganographyDecode",
                    "steganographyCapacity",
                    "steganographyCanEncode"
                ];

                for (const name of requiredFunctions) {

                    if (typeof this.module[name] !== "function") {

                        throw new Error(
                            `Missing WebAssembly export: ${name}`
                        );

                    }

                }

                this.backend = "wasm";

                console.info(
                    "[CIPHER OS] Steganography WASM initialized."
                );

            } catch (error) {

                console.warn(
                    "[CIPHER OS] WASM initialization failed. Using JavaScript.",
                    error
                );

                this.module = null;

                this.backend = "javascript";

            }

            this.initialized = true;

            return this;

        })();

        return this.initializationPromise;

    }


    /**
     * Encode a message into an RGBA image.
     *
     * Returns a new Uint8Array.
     * The original image is never modified.
     */
    async encode(rgba, width, height, message) {

        await this.initialize();

        if (this.backend === "wasm") {

            try {

                const result = this.module.steganographyEncode(
                    rgba,
                    width,
                    height,
                    message
                );

                return new Uint8Array(result);

            } catch (error) {

                console.warn(
                    "[CIPHER OS] WASM encoding failed. Using JS fallback.",
                    error
                );

            }

        }

        return LSBEncoder.encode(
            rgba,
            width,
            height,
            message
        );

    }


    /**
     * Decode a hidden message from an RGBA image.
     */
    async decode(rgba, width, height) {

        await this.initialize();

        if (this.backend === "wasm") {

            try {

                return this.module.steganographyDecode(
                    rgba,
                    width,
                    height
                );

            } catch (error) {

                console.warn(
                    "[CIPHER OS] WASM decoding failed. Using JS fallback.",
                    error
                );

            }

        }

        return LSBDecoder.decode(
            rgba,
            width,
            height
        );

    }


    /**
     * Calculate maximum message capacity.
     */
    async calculateCapacity(width, height) {

        await this.initialize();

        if (this.backend === "wasm") {

            try {

                return this.module.steganographyCapacity(
                    width,
                    height
                );

            } catch (error) {

                console.warn(
                    "[CIPHER OS] WASM capacity calculation failed.",
                    error
                );

            }

        }

        return CapacityCalculator.calculateCapacity(
            width,
            height
        );

    }


    /**
     * Check whether the message fits inside the image.
     *
     * messageSize must be measured in UTF-8 bytes.
     */
    async canEncode(width, height, messageSize) {

        await this.initialize();

        if (this.backend === "wasm") {

            try {

                return this.module.steganographyCanEncode(
                    width,
                    height,
                    messageSize
                );

            } catch (error) {

                console.warn(
                    "[CIPHER OS] WASM capacity validation failed.",
                    error
                );

            }

        }

        return CapacityCalculator.canEncode(
            width,
            height,
            messageSize
        );

    }


    /**
     * Get active execution backend.
     */
    getBackend() {

        return this.backend;

    }


    /**
     * Check initialization state.
     */
    isInitialized() {

        return this.initialized;

    }

}
