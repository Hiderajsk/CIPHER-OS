
/**
 * CIPHER OS — File Handler
 *
 * Handles file reading and file information.
 */

export class FileHandler {

    /**
     * Validate a selected file.
     */
    static validate(file, maxSize = 50 * 1024 * 1024) {

        if (!(file instanceof File)) {
            throw new TypeError("Invalid file.");
        }

        if (file.size === 0) {
            throw new Error("The selected file is empty.");
        }

        if (file.size > maxSize) {
            throw new Error("File size exceeds the allowed limit.");
        }

        return true;
    }

    /**
     * Read file as text.
     */
    static async readText(file) {

        this.validate(file);

        return await file.text();
    }

    /**
     * Read file as ArrayBuffer.
     */
    static async readBuffer(file) {

        this.validate(file);

        return await file.arrayBuffer();
    }

    /**
     * Read file as Uint8Array.
     */
    static async readBytes(file) {

        const buffer = await this.readBuffer(file);

        return new Uint8Array(buffer);
    }

    /**
     * Read file as Data URL.
     */
    static readDataURL(file) {

        this.validate(file);

        return new Promise((resolve, reject) => {

            const reader = new FileReader();

            reader.onload = () => resolve(reader.result);

            reader.onerror = () => {
                reject(reader.error || new Error("File reading failed."));
            };

            reader.onabort = () => {
                reject(new Error("File reading was cancelled."));
            };

            reader.readAsDataURL(file);
        });
    }

    /**
     * Get basic file information.
     */
    static getInfo(file) {

        if (!(file instanceof File)) {
            throw new TypeError("Invalid file.");
        }

        return {
            name: file.name,
            size: file.size,
            type: file.type || "application/octet-stream",
            extension: file.name.includes(".")
                ? file.name.split(".").pop().toLowerCase()
                : "",
            lastModified: file.lastModified
        };
    }

    /**
     * Format file size.
     */
    static formatSize(bytes) {

        if (!Number.isFinite(bytes) || bytes < 0) {
            throw new RangeError("Invalid file size.");
        }

        if (bytes === 0) return "0 Bytes";

        const units = ["Bytes", "KB", "MB", "GB", "TB"];

        const index = Math.min(
            Math.floor(Math.log(bytes) / Math.log(1024)),
            units.length - 1
        );

        return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
    }

}
