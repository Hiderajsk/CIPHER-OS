
/**
 * CIPHER OS — Validation Utilities
 *
 * Reusable validation methods for user inputs.
 */

export class Validation {

    /**
     * Check whether a value is empty.
     */
    static isEmpty(value) {

        return value === null ||
               value === undefined ||
               String(value).trim() === "";
    }

    /**
     * Validate hexadecimal input.
     */
    static isHex(value) {

        if (typeof value !== "string") return false;

        const clean = value.replace(/\s+/g, "");

        return clean.length > 0 &&
               /^[0-9a-fA-F]+$/.test(clean);
    }

    /**
     * Validate binary input.
     */
    static isBinary(value) {

        return typeof value === "string" &&
               /^[01]+$/.test(value);
    }

    /**
     * Validate positive integer.
     */
    static isPositiveInteger(value) {

        const number = Number(value);

        return Number.isInteger(number) && number > 0;
    }

    /**
     * Validate number within a range.
     */
    static isInRange(value, min, max) {

        const number = Number(value);

        return Number.isFinite(number) &&
               number >= min &&
               number <= max;
    }

    /**
     * Validate email address.
     */
    static isEmail(value) {

        if (typeof value !== "string") return false;

        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    }

    /**
     * Validate a file extension.
     */
    static hasExtension(file, extensions = []) {

        if (!file || typeof file.name !== "string") {
            return false;
        }

        const extension = file.name
            .split(".")
            .pop()
            .toLowerCase();

        return extensions.some(item =>
            item.replace(/^\./, "").toLowerCase() === extension
        );
    }

    /**
     * Validate a password length.
     */
    static isValidLength(value, min = 1, max = 255) {

        if (typeof value !== "string") return false;

        return value.length >= min && value.length <= max;
    }

    /**
     * Validate a required HTML input.
     */
    static validateInput(input) {

        if (!input || typeof input.value !== "string") {
            return {
                valid: false,
                message: "Invalid input element."
            };
        }

        const value = input.value.trim();

        if (input.required && !value) {
            return {
                valid: false,
                message: "This field is required."
            };
        }

        if (input.type === "email" && value && !this.isEmail(value)) {
            return {
                valid: false,
                message: "Enter a valid email address."
            };
        }

        if (input.minLength > 0 && value.length < input.minLength) {
            return {
                valid: false,
                message: `Minimum ${input.minLength} characters required.`
            };
        }

        if (input.maxLength > 0 && value.length > input.maxLength) {
            return {
                valid: false,
                message: `Maximum ${input.maxLength} characters allowed.`
            };
        }

        return {
            valid: true,
            message: ""
        };
    }

}
