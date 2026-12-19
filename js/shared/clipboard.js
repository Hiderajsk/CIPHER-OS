
/**
 * CIPHER OS — Clipboard Manager
 *
 * Provides reusable clipboard operations.
 */

export class Clipboard {

    /**
     * Copy text to clipboard.
     */
    static async copy(text) {

        if (text === null || text === undefined) {
            throw new TypeError("Nothing to copy.");
        }

        const value = String(text);

        try {

            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(value);
                return true;
            }

            // Fallback for older browsers.
            const textarea = document.createElement("textarea");

            textarea.value = value;
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";

            document.body.appendChild(textarea);

            textarea.select();

            const success = document.execCommand("copy");

            textarea.remove();

            if (!success) {
                throw new Error("Clipboard copy failed.");
            }

            return true;

        } catch (error) {
            throw new Error("Unable to copy to clipboard.", {
                cause: error
            });
        }
    }

    /**
     * Read text from clipboard.
     */
    static async read() {

        if (!navigator.clipboard?.readText) {
            throw new Error("Clipboard reading is not supported.");
        }

        try {
            return await navigator.clipboard.readText();
        } catch (error) {
            throw new Error("Unable to read clipboard.", {
                cause: error
            });
        }
    }

    /**
     * Check clipboard API availability.
     */
    static isSupported() {
        return Boolean(navigator.clipboard);
    }

}
