
/**
 * =========================================================
 * CIPHER OS — ENIGMA REFLECTOR
 * File: js/enigma/reflector.js
 *
 * Responsibilities:
 * - Maintain reflector B and C wiring.
 * - Convert incoming signal to reflected output.
 * - Provide visual mapping information.
 * =========================================================
 */

(function (global) {

    "use strict";

    const CipherOS = global.CipherOS =
        global.CipherOS || {};

    const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

    const REFLECTOR_CONFIGS = {

        B: "YRUHQSLDPXNGOKMIEBFZCWVJAT",

        C: "FVPJIAOYEDRZXWGCTKUQSBNMHL"

    };


    class EnigmaReflector {

        constructor(type = "B") {

            this.setType(type);

        }


        /**
         * Configure reflector.
         */
        setType(type) {

            if (!REFLECTOR_CONFIGS[type]) {

                throw new Error(
                    "Unsupported reflector: " + type
                );

            }

            this.type = type;

            this.wiring = REFLECTOR_CONFIGS[type];

        }


        /**
         * Convert letter index into its reflected index.
         */
        reflect(input) {

            if (!Number.isInteger(input) ||
                input < 0 ||
                input > 25) {

                throw new Error(
                    "Invalid reflector input."
                );

            }

            return ALPHABET.indexOf(
                this.wiring[input]
            );

        }


        /**
         * Return reflected character.
         */
        reflectLetter(letter) {

            const index = ALPHABET.indexOf(
                String(letter).toUpperCase()
            );

            if (index === -1) {
                throw new Error(
                    "Invalid reflector character."
                );
            }

            return this.wiring[index];

        }


        getState() {

            return {

                type: this.type,

                wiring: this.wiring

            };

        }

    }


    CipherOS.EnigmaReflector = EnigmaReflector;

})(window);
