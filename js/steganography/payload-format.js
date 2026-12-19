
/**
 * CIPHER OS — Payload Format
 *
 * File: js/steganography/payload-format.js
 *
 * Responsibilities:
 * 1. Convert messages into UTF-8 bytes.
 * 2. Convert bytes into binary representations.
 * 3. Construct the CIPHER OS payload header.
 * 4. Parse and validate payload headers.
 *
 * Payload structure:
 *
 * [ CSTG ][ MESSAGE LENGTH ][ MESSAGE DATA ]
 *   4 B        4 B              Variable
 *
 * Message length is stored in big-endian format.
 */

export class PayloadFormat {

    static MAGIC = new Uint8Array([
        0x43, 0x53, 0x54, 0x47
    ]);

    static HEADER_SIZE = 8;

    static encoder = new TextEncoder();

    static decoder = new TextDecoder("utf-8", {
        fatal: true
    });


    /**
     * Convert text into UTF-8 bytes.
     */
    static textToBytes(message) {

        return this.encoder.encode(String(message));
    }


    /**
     * Convert UTF-8 bytes into text.
     */
    static bytesToText(bytes) {

        return this.decoder.decode(bytes);
    }


    /**
     * Convert a single byte into 8 binary bits.
     */
    static byteToBinary(byte) {

        return (byte & 0xFF)
            .toString(2)
            .padStart(8, "0");
    }


    /**
     * Convert bytes into a binary string.
     */
    static bytesToBinary(bytes) {

        return Array.from(
            bytes,
            byte => this.byteToBinary(byte)
        ).join("");
    }


    /**
     * Construct the complete CIPHER OS payload.
     *
     * The output matches the C++ LSB implementation.
     */
    static createPayload(message) {

        const messageBytes = this.textToBytes(message);

        if (messageBytes.length > 0xFFFFFFFF) {
            throw new Error("Message exceeds payload size limit.");
        }

        const payload = new Uint8Array(
            this.HEADER_SIZE + messageBytes.length
        );

        // Header: CSTG.
        payload.set(this.MAGIC, 0);

        // Header: four-byte big-endian message length.
        const length = messageBytes.length;

        payload[4] = (length >>> 24) & 0xFF;
        payload[5] = (length >>> 16) & 0xFF;
        payload[6] = (length >>> 8) & 0xFF;
        payload[7] = length & 0xFF;

        // Append UTF-8 message data.
        payload.set(messageBytes, this.HEADER_SIZE);

        return payload;
    }


    /**
     * Validate and read a payload header.
     */
    static parseHeader(payload) {

        if (!(payload instanceof Uint8Array)) {
            throw new TypeError("Payload must be a Uint8Array.");
        }

        if (payload.length < this.HEADER_SIZE) {
            throw new Error("Payload header is incomplete.");
        }

        for (let i = 0; i < 4; i++) {

            if (payload[i] !== this.MAGIC[i]) {
                throw new Error("Invalid CIPHER OS payload.");
            }
        }

        const length =
            payload[4] * 0x1000000 +
            payload[5] * 0x10000 +
            payload[6] * 0x100 +
            payload[7];

        if (length > payload.length - this.HEADER_SIZE) {
            throw new Error("Payload length is invalid.");
        }

        return {
            magic: "CSTG",
            messageLength: length,
            headerSize: this.HEADER_SIZE
        };
    }


    /**
     * Extract the message from a complete payload.
     */
    static extractMessage(payload) {

        const header = this.parseHeader(payload);

        const messageBytes = payload.slice(
            this.HEADER_SIZE,
            this.HEADER_SIZE + header.messageLength
        );

        return this.bytesToText(messageBytes);
    }


    /**
     * Return the binary representation of a message.
     *
     * This excludes the header so the UI can explain
     * the user's actual secret message separately.
     */
    static getMessageBinary(message) {

        return this.bytesToBinary(
            this.textToBytes(message)
        );
    }

}
