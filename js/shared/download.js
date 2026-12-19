
/**
 * CIPHER OS — Download Manager
 *
 * Handles downloading text, Blob and file data.
 */

export class Download {

    /**
     * Download a Blob.
     */
    static blob(blob, filename = "download") {

        if (!(blob instanceof Blob)) {
            throw new TypeError("Expected a valid Blob.");
        }

        return this._trigger(blob, filename);
    }

    /**
     * Download text content.
     */
    static text(content, filename = "download.txt",
                 mimeType = "text/plain;charset=utf-8") {

        const blob = new Blob(
            [String(content)],
            { type: mimeType }
        );

        return this._trigger(blob, filename);
    }

    /**
     * Download a Uint8Array or ArrayBuffer.
     */
    static bytes(data, filename = "download.bin",
                 mimeType = "application/octet-stream") {

        if (!(data instanceof Uint8Array) &&
            !(data instanceof ArrayBuffer)) {
            throw new TypeError("Expected binary data.");
        }

        const blob = new Blob(
            [data],
            { type: mimeType }
        );

        return this._trigger(blob, filename);
    }

    /**
     * Download a file using a temporary object URL.
     */
    static _trigger(blob, filename) {

        if (!filename || typeof filename !== "string") {
            throw new TypeError("Invalid filename.");
        }

        const url = URL.createObjectURL(blob);

        const anchor = document.createElement("a");

        anchor.href = url;
        anchor.download = filename;
        anchor.style.display = "none";

        document.body.appendChild(anchor);

        anchor.click();
        anchor.remove();

        // Allow the browser to start the download.
        setTimeout(() => URL.revokeObjectURL(url), 1000);

        return true;
    }

}
