
/**
 * CIPHER OS — Error Handler
 *
 * Centralized error management for all modules.
 */

export class ErrorHandler {

    /**
     * Create a standardized error.
     */
    static create(message, code = "GENERAL_ERROR", cause = null) {

        const error = new Error(message, { cause });

        error.name = "CipherOSError";
        error.code = code;

        return error;
    }

    /**
     * Handle and log an error.
     */
    static handle(error, context = "CIPHER OS") {

        const details = {
            context,
            name: error?.name || "Error",
            message: error?.message || String(error),
            code: error?.code || "UNKNOWN_ERROR",
            timestamp: new Date().toISOString()
        };

        console.error("[CIPHER OS ERROR]", details);

        return details;
    }

    /**
     * Display an error in a UI element.
     */
    static display(error, element) {

        if (!element) {
            return this.handle(error);
        }

        const message = error?.message || String(error);

        element.textContent = message;

        element.hidden = false;

        element.setAttribute("role", "alert");

        return message;
    }

    /**
     * Clear an error message.
     */
    static clear(element) {

        if (!element) return;

        element.textContent = "";
        element.hidden = true;

        element.removeAttribute("role");
    }

    /**
     * Execute an asynchronous operation safely.
     */
    static async execute(callback, context = "CIPHER OS") {

        try {

            return await callback();

        } catch (error) {

            this.handle(error, context);

            throw error;
        }
    }

}
