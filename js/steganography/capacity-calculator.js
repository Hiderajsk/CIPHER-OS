
/**
 * CIPHER OS — Steganography Capacity Calculator
 *
 * File: js/steganography/capacity-calculator.js
 *
 * Each pixel contains:
 * - Red:   1 usable bit
 * - Green: 1 usable bit
 * - Blue:  1 usable bit
 * - Alpha: 0 usable bits
 *
 * Eight bits form one byte.
 * Eight bytes are reserved for the CSTG payload header.
 */

export class CapacityCalculator {

    static RGB_CHANNELS = 3;

    static BITS_PER_BYTE = 8;

    static HEADER_SIZE = 8;


    /**
     * Calculate total number of available embedding bits.
     */
    static calculateAvailableBits(width, height) {

        this.validateDimensions(width, height);

        return width * height * this.RGB_CHANNELS;
    }


    /**
     * Calculate total available bytes before header reservation.
     */
    static calculateTotalBytes(width, height) {

        return Math.floor(
            this.calculateAvailableBits(width, height) /
            this.BITS_PER_BYTE
        );
    }


    /**
     * Calculate maximum message capacity.
     *
     * The header consumes eight bytes.
     */
    static calculateCapacity(width, height) {

        const totalBytes = this.calculateTotalBytes(
            width,
            height
        );

        return Math.max(
            0,
            totalBytes - this.HEADER_SIZE
        );
    }


    /**
     * Check whether a message fits inside an image.
     *
     * messageSize must be measured in UTF-8 bytes,
     * not JavaScript character count.
     */
    static canEncode(width, height, messageSize) {

        if (!Number.isSafeInteger(messageSize) ||
            messageSize < 0) {

            throw new RangeError("Invalid message size.");
        }

        return messageSize <=
            this.calculateCapacity(width, height);
    }


    /**
     * Calculate used capacity percentage.
     */
    static calculateUsage(width, height, messageSize) {

        const capacity = this.calculateCapacity(
            width,
            height
        );

        if (capacity === 0) return 0;

        return Math.min(
            100,
            (messageSize / capacity) * 100
        );
    }


    /**
     * Return formatted capacity information.
     */
    static getStatistics(width, height, messageSize = 0) {

        const availableBits = this.calculateAvailableBits(
            width,
            height
        );

        const capacity = this.calculateCapacity(
            width,
            height
        );

        return {

            width,
            height,

            totalPixels: width * height,

            availableBits,

            totalBytes: this.calculateTotalBytes(
                width,
                height
            ),

            reservedHeaderBytes: this.HEADER_SIZE,

            maximumMessageBytes: capacity,

            messageBytes: messageSize,

            canEncode: this.canEncode(
                width,
                height,
                messageSize
            ),

            usagePercentage: this.calculateUsage(
                width,
                height,
                messageSize
            )
        };
    }


    /**
     * Validate image dimensions.
     */
    static validateDimensions(width, height) {

        if (!Number.isSafeInteger(width) ||
            !Number.isSafeInteger(height) ||
            width <= 0 ||
            height <= 0) {

            throw new RangeError("Invalid image dimensions.");
        }

        const pixels = width * height;

        if (!Number.isSafeInteger(pixels) ||
            !Number.isSafeInteger(pixels * 3)) {

            throw new RangeError("Image dimensions are too large.");
        }

        return true;
    }

}
