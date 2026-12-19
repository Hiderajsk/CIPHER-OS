
/**
 * CIPHER OS — LSB Encoder
 *
 * File: js/steganography/lsb-encoder.js
 *
 * Responsibilities:
 * 1. Construct the CSTG payload.
 * 2. Convert payload bytes into bits.
 * 3. Embed bits into RGB least significant bits.
 * 4. Preserve original alpha channel values.
 *
 * Pixel format: RGBA
 * Embedding channels: RGB
 * Bits per channel: 1
 *
 * Payload:
 * [ CSTG ][ 4-byte length ][ UTF-8 message ]
 */

import { PayloadFormat } from "./payload-format.js";


export class LSBEncoder {

    /**
     * Embed a secret message into an RGBA image.
     *
     * @param {Uint8Array|Uint8ClampedArray} rgba
     * @param {number} width
     * @param {number} height
     * @param {string} message
     * @returns {Uint8Array}
     */
    static encode(rgba, width, height, message) {

        this.validateImage(rgba, width, height);

        if (typeof message !== "string" || message.length === 0) {

            throw new Error(
                "Please enter a non-empty secret message."
            );

        }


        // -------------------------------------------------
        // STEP 1: CREATE COMPLETE PAYLOAD
        // -------------------------------------------------

        const payload = PayloadFormat.createPayload(message);

        const availableBits = width * height * 3;

        const requiredBits = payload.length * 8;

        if (requiredBits > availableBits) {

            throw new Error(
                "Message exceeds image capacity."
            );

        }


        // -------------------------------------------------
        // STEP 2: COPY ORIGINAL PIXELS
        // -------------------------------------------------

        const output = new Uint8Array(rgba);

        let bitIndex = 0;


        // -------------------------------------------------
        // STEP 3: EMBED PAYLOAD BITS
        // -------------------------------------------------

        for (const payloadByte of payload) {

            // Read from most significant bit to least.
            for (let bit = 7; bit >= 0; bit--) {

                const currentBit =
                    (payloadByte >> bit) & 1;

                const pixelIndex =
                    Math.floor(bitIndex / 3);

                const channelIndex =
                    bitIndex % 3;

                const rgbaIndex =
                    pixelIndex * 4 + channelIndex;


                // Preserve upper seven bits.
                // Replace only the least significant bit.
                output[rgbaIndex] =
                    (output[rgbaIndex] & 0xFE) |
                    currentBit;

                bitIndex++;

            }

        }

        return output;

    }


    /**
     * Validate image buffer and dimensions.
     */
    static validateImage(rgba, width, height) {

        if (!(rgba instanceof Uint8Array) &&
            !(rgba instanceof Uint8ClampedArray)) {

            throw new TypeError(
                "Invalid RGBA pixel buffer."
            );

        }

        if (!Number.isSafeInteger(width) ||
            !Number.isSafeInteger(height) ||
            width <= 0 ||
            height <= 0) {

            throw new RangeError(
                "Invalid image dimensions."
            );

        }

        const expectedSize = width * height * 4;

        if (rgba.length !== expectedSize) {

            throw new Error(
                "RGBA buffer does not match image dimensions."
            );

        }

    }


    /**
     * Count modified pixels.
     *
     * A pixel is counted once even if multiple
     * RGB channels have changed.
     */
    static countModifiedPixels(original, modified, width, height) {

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

}
