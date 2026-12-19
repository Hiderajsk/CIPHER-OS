
/**
 * CIPHER OS — Pixel Manager
 *
 * File: js/steganography/pixel-manager.js
 *
 * Responsibilities:
 * 1. Generate a sample cover image.
 * 2. Load user-selected images.
 * 3. Read and update ImageData.
 * 4. Display original and modified pixels.
 * 5. Preserve the original image buffer.
 *
 * Canvas API is used for image processing.
 */

export class PixelManager {

    constructor() {

        this.width = 320;
        this.height = 200;

        this.originalImageData = null;
        this.currentImageData = null;

        this.fileName = "cipher-sample.png";

    }


    /**
     * Create a generated sample image.
     *
     * This avoids external image dependencies.
     */
    createSampleImage() {

        const canvas = document.createElement("canvas");

        canvas.width = this.width;
        canvas.height = this.height;

        const context = canvas.getContext("2d", {
            willReadFrequently: true
        });

        const gradient = context.createLinearGradient(
            0,
            0,
            this.width,
            this.height
        );

        gradient.addColorStop(0, "#06172b");
        gradient.addColorStop(0.5, "#07506b");
        gradient.addColorStop(1, "#080e20");

        context.fillStyle = gradient;

        context.fillRect(
            0,
            0,
            this.width,
            this.height
        );

        // Draw a decorative digital grid.
        context.strokeStyle = "rgba(0,217,255,0.16)";
        context.lineWidth = 1;

        for (let x = 0; x < this.width; x += 20) {

            context.beginPath();
            context.moveTo(x, 0);
            context.lineTo(x, this.height);
            context.stroke();
        }

        for (let y = 0; y < this.height; y += 20) {

            context.beginPath();
            context.moveTo(0, y);
            context.lineTo(this.width, y);
            context.stroke();
        }

        // Draw a central cybersecurity symbol.
        context.strokeStyle = "#00d9ff";
        context.lineWidth = 3;

        context.beginPath();

        context.arc(
            this.width / 2,
            this.height / 2,
            38,
            0,
            Math.PI * 2
        );

        context.stroke();

        context.fillStyle = "rgba(0,217,255,0.1)";

        context.fill();

        context.font = "bold 22px monospace";

        context.textAlign = "center";
        context.textBaseline = "middle";

        context.fillStyle = "#d9faff";

        context.fillText(
            "CIPHER",
            this.width / 2,
            this.height / 2
        );

        this.originalImageData = context.getImageData(
            0,
            0,
            this.width,
            this.height
        );

        this.currentImageData = this.cloneImageData(
            this.originalImageData
        );

        this.fileName = "cipher-sample.png";

        return this.originalImageData;
    }


    /**
     * Load a user-selected image.
     *
     * Images are scaled to a maximum of 1200 x 1200
     * while preserving their aspect ratio.
     */
    async loadImage(file) {

        if (!(file instanceof File)) {
            throw new TypeError("Invalid image file.");
        }

        if (!file.type.startsWith("image/")) {
            throw new Error("Please select a valid image.");
        }

        const allowedTypes = [
            "image/png",
            "image/jpeg",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            throw new Error("Unsupported image format.");
        }

        if (file.size > 15 * 1024 * 1024) {
            throw new Error("Image must be smaller than 15 MB.");
        }

        const bitmap = await createImageBitmap(file);

        try {

            const scale = Math.min(
                1,
                1200 / bitmap.width,
                1200 / bitmap.height
            );

            this.width = Math.max(
                1,
                Math.round(bitmap.width * scale)
            );

            this.height = Math.max(
                1,
                Math.round(bitmap.height * scale)
            );

            const canvas = document.createElement("canvas");

            canvas.width = this.width;
            canvas.height = this.height;

            const context = canvas.getContext("2d", {
                willReadFrequently: true
            });

            context.drawImage(
                bitmap,
                0,
                0,
                this.width,
                this.height
            );

            this.originalImageData = context.getImageData(
                0,
                0,
                this.width,
                this.height
            );

            this.currentImageData = this.cloneImageData(
                this.originalImageData
            );

            this.fileName = file.name;

            return this.originalImageData;

        } finally {

            bitmap.close();

        }
    }


    /**
     * Create a safe copy of ImageData.
     */
    cloneImageData(imageData) {

        return new ImageData(
            new Uint8ClampedArray(imageData.data),
            imageData.width,
            imageData.height
        );
    }


    /**
     * Get a copy of the original RGBA pixel buffer.
     */
    getOriginalPixels() {

        if (!this.originalImageData) {
            throw new Error("No image has been loaded.");
        }

        return new Uint8Array(
            this.originalImageData.data
        );
    }


    /**
     * Get original ImageData.
     */
    getOriginalImageData() {

        if (!this.originalImageData) {
            throw new Error("No image has been loaded.");
        }

        return this.originalImageData;
    }


    /**
     * Store modified pixel information.
     */
    setModifiedPixels(pixelArray) {

        const expectedSize =
            this.width * this.height * 4;

        if (pixelArray.length !== expectedSize) {
            throw new Error("Modified pixel buffer has an invalid size.");
        }

        this.currentImageData = new ImageData(
            new Uint8ClampedArray(pixelArray),
            this.width,
            this.height
        );

        return this.currentImageData;
    }


    /**
     * Get the modified ImageData.
     */
    getModifiedImageData() {

        return this.currentImageData;
    }


    /**
     * Get RGB values for a selected pixel.
     */
    getPixel(x, y, imageData = this.originalImageData) {

        if (!imageData) {
            throw new Error("No image data available.");
        }

        if (x < 0 || y < 0 ||
            x >= this.width ||
            y >= this.height) {

            throw new RangeError("Pixel coordinates are invalid.");
        }

        const index = (y * this.width + x) * 4;

        const data = imageData.data;

        return {

            x,
            y,

            red: data[index],
            green: data[index + 1],
            blue: data[index + 2],
            alpha: data[index + 3],

            index

        };
    }


    /**
     * Convert a channel value to eight-bit binary.
     */
    toBinary(value) {

        return (value & 0xFF)
            .toString(2)
            .padStart(8, "0");
    }


    /**
     * Render ImageData onto a canvas.
     */
    renderImage(canvas, imageData) {

        if (!canvas || !imageData) {
            throw new Error("Canvas or image data is missing.");
        }

        canvas.width = imageData.width;
        canvas.height = imageData.height;

        const context = canvas.getContext("2d", {
            willReadFrequently: true
        });

        context.putImageData(imageData, 0, 0);

        return true;
    }


    /**
     * Get image dimensions.
     */
    getDimensions() {

        return {

            width: this.width,
            height: this.height,

            pixels: this.width * this.height

        };
    }


    /**
     * Restore the original image.
     */
    reset() {

        if (!this.originalImageData) return;

        this.currentImageData = this.cloneImageData(
            this.originalImageData
        );
    }

}
