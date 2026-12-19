
/**
 * =========================================================
 * CIPHER OS — ENIGMA ROTOR
 * File: js/enigma/rotor.js
 *
 * Responsibilities:
 * - Store historical Enigma rotor wiring.
 * - Calculate forward and backward substitutions.
 * - Maintain rotor positions and ring settings.
 * - Detect rotor notch positions.
 *
 * Note:
 * Actual encryption is performed by C++ WebAssembly.
 * This class is used to visualize the signal path.
 * =========================================================
 */

(function (global) {

    "use strict";

    const CipherOS = global.CipherOS =
        global.CipherOS || {};

    const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

    const ROTOR_CONFIGS = {

        I: {
            wiring: "EKMFLGDQVZNTOWYHXUSPAIBRCJ",
            notch: "Q"
        },

        II: {
            wiring: "AJDKSIRUXBLHWTMCQGZNPYFVOE",
            notch: "E"
        },

        III: {
            wiring: "BDFHJLCPRTXVZNYEIWGAKMUSQO",
            notch: "V"
        },

        IV: {
            wiring: "ESOVPZJAYQUIRHXLNFTGKDCMWB",
            notch: "J"
        },

        V: {
            wiring: "VZBRGITYUPSDNHLXAWMJQOFECK",
            notch: "Z"
        }

    };


    class EnigmaRotor {

        constructor(name, position = "A", ring = 1) {

            const config = ROTOR_CONFIGS[name];

            if (!config) {
                throw new Error(
                    "Unsupported rotor: " + name
                );
            }

            this.name = name;

            this.wiring = config.wiring;
            this.notch = config.notch;

            this.position = this.toIndex(position);
            this.ring = ring;

            this.forwardMap = [];
            this.backwardMap = [];

            this.buildMaps();
        }


        /**
         * Convert a letter to an alphabet index.
         */
        toIndex(letter) {

            const index = ALPHABET.indexOf(
                String(letter).toUpperCase()
            );

            if (index === -1) {
                throw new Error(
                    "Invalid rotor character."
                );
            }

            return index;
        }


        /**
         * Convert an index back to a letter.
         */
        toLetter(index) {

            return ALPHABET[
                ((index % 26) + 26) % 26
            ];
        }


        /**
         * Build forward and reverse wiring maps.
         */
        buildMaps() {

            this.forwardMap = [];
            this.backwardMap = [];

            for (let i = 0; i < 26; i++) {

                const output =
                    this.toIndex(this.wiring[i]);

                this.forwardMap[i] = output;

                this.backwardMap[output] = i;
            }

        }


        /**
         * Effective rotor offset.
         *
         * Rotor position and ring setting are both
         * considered during substitution.
         */
        getOffset() {

            return this.position - (this.ring - 1);
        }


        /**
         * Signal entering from the keyboard side.
         */
        encodeForward(input) {

            const offset = this.getOffset();

            const shifted =
                (input + offset + 26) % 26;

            const wired = this.forwardMap[shifted];

            return (wired - offset + 26) % 26;
        }


        /**
         * Signal returning from the reflector.
         */
        encodeBackward(input) {

            const offset = this.getOffset();

            const shifted =
                (input + offset + 26) % 26;

            const wired = this.backwardMap[shifted];

            return (wired - offset + 26) % 26;
        }


        /**
         * Check whether the rotor is at its notch.
         *
         * Ring setting affects the visible notch position.
         */
        atNotch() {

            const notchIndex =
                this.toIndex(this.notch);

            const visibleNotch =
                (notchIndex - (this.ring - 1) + 26) % 26;

            return this.position === visibleNotch;
        }


        /**
         * Advance rotor by one position.
         */
        step() {

            this.position =
                (this.position + 1) % 26;

        }


        /**
         * Set rotor position.
         */
        setPosition(letter) {

            this.position = this.toIndex(letter);

        }


        /**
         * Set ring setting.
         */
        setRing(value) {

            if (!Number.isInteger(value) ||
                value < 1 ||
                value > 26) {

                throw new Error(
                    "Ring setting must be between 1 and 26."
                );
            }

            this.ring = value;

        }


        /**
         * Get visible rotor letter.
         */
        getPositionLetter() {

            return this.toLetter(this.position);

        }


        /**
         * Get the complete rotor state.
         */
        getState() {

            return {

                name: this.name,

                position: this.getPositionLetter(),

                positionIndex: this.position,

                ring: this.ring,

                notch: this.notch,

                atNotch: this.atNotch()

            };

        }

    }


    CipherOS.EnigmaRotor = EnigmaRotor;

    CipherOS.ENIGMA_ROTOR_CONFIGS = ROTOR_CONFIGS;

})(window);
