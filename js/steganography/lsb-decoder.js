
/**
 * CIPHER OS — LSB Decoder
 *
 * File: js/steganography/lsb-decoder.js
 *
 * Responsibilities:
 * 1. Read RGB least significant bits.
 * 2. Reconstruct bytes from pixel channels.
 * 3. Validate the CSTG payload header.
 * 4. Recover the UTF-8 message.
 *
 * Pixel format: RGBA
 * Reading channels: RGB only
 * Alpha channel: ignored
 *
 * Payload:
 * [ CSTG ][ 4-byte length ][ UTF-8 message ]
 */

import { PayloadFormat } from "./payload-format.js";


export class LSBDecoder {

    /**
     * Decode a hidden message from an RGBA buffer.
     *
     * @param {Uint8Array|Uint8ClampedArray} rgba
     * @param {number} width
     * @param {number} height
     * @returns {string}
     */
    static decode(rgba, width, height) {

        this.validateImage(rgba, width, height);

        const availableBytes = Math.floor(
            (width * height * 3) / 8
        );

        if (availableBytes < PayloadFormat.HEADER_SIZE) {

            throw new Error(
                "Image is too small to contain a CIPHER OS payload."
            );

        }

        let bitIndex = 0;


        /**
         * Read eight consecutive RGB LSBs.
         *
         * Bits are reconstructed MSB first,
         * matching the existing LSB encoder.
         */
        const readByte = () => {

            let value = 0;

            for (let bit = 0; bit < 8; bit++) {

                const pixelIndex = Math.floor(bitIndex / 3);

                const channelIndex = bitIndex % 3;

                const rgbaIndex =
                    pixelIndex * 4 + channelIndex;

                const currentBit = rgba[rgbaIndex] & 1;

                value = (value << 1) | currentBit;

                bitIndex++;

            }

            return value;

        };


        // -------------------------------------------------
        // STEP 1: READ THE FOUR-BYTE MAGIC IDENTIFIER
        // -------------------------------------------------

        const magic = new Uint8Array(4);

        for (let i = 0; i < 4; i++) {

            magic[i] = readByte();

        }

        for (let i = 0; i < 4; i++) {

            if (magic[i] !== PayloadFormat.MAGIC[i]) {

                throw new Error(
                    "No valid CIPHER OS payload found in this image."
                );

            }

        }


        // -------------------------------------------------
        // STEP 2: READ THE FOUR-BYTE MESSAGE LENGTH
        // -------------------------------------------------

        const lengthBytes = new Uint8Array(4);

        for (let i = 0; i < 4; i++) {

            lengthBytes[i] = readByte();

        }

        // Big-endian unsigned length.
        const messageLength =
            lengthBytes[0] * 0x1000000 +
            lengthBytes[1] * 0x10000 +
            lengthBytes[2] * 0x100 +
            lengthBytes[3];


        // -------------------------------------------------
        // STEP 3: VALIDATE THE MESSAGE LENGTH
        // -------------------------------------------------

        const remainingBytes =
            availableBytes - PayloadFormat.HEADER_SIZE;

        if (messageLength > remainingBytes) {

            throw new Error(
                "Payload length is invalid. Image may be corrupted."
            );

        }


        // -------------------------------------------------
        // STEP 4: EXTRACT MESSAGE DATA
        // -------------------------------------------------

        const messageBytes = new Uint8Array(messageLength);

        for (let i = 0; i < messageLength; i++) {

            messageBytes[i] = readByte();

        }


        // -------------------------------------------------
        // STEP 5: DECODE UTF-8
        // -------------------------------------------------

        try {

            return PayloadFormat.bytesToText(messageBytes);

        } catch {

            throw new Error(
                "Message extraction failed. Invalid UTF-8 payload."
            );

        }

    }


    /**
     * Validate the supplied image buffer.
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
                "Pixel buffer does not match image dimensions."
            );

        }

    }

}
