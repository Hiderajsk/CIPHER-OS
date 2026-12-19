
/**
 * =========================================================
 * CIPHER OS — ENIGMA PLUGBOARD
 * File: js/enigma/plugboard.js
 *
 * Responsibilities:
 * - Parse plugboard letter pairs.
 * - Validate plugboard connections.
 * - Apply reciprocal letter substitution.
 * - Provide mapping information for visualization.
 * =========================================================
 */

(function (global) {

    "use strict";

    const CipherOS = global.CipherOS =
        global.CipherOS || {};

    const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";


    class EnigmaPlugboard {

        constructor(pairs = "") {

            this.mapping = new Map();

            this.configure(pairs);

        }


        /**
         * Configure plugboard pairs.
         *
         * Example:
         * AB CD EF
         */
        configure(pairs = "") {

            this.mapping.clear();

            const normalized =
                String(pairs).toUpperCase().trim();

            if (!normalized) {
                return;
            }

            const tokens = normalized.split(/\s+/);

            const used = new Set();

            if (tokens.length > 10) {

                throw new Error(
                    "A maximum of 10 plugboard pairs is allowed."
                );

            }

            for (const pair of tokens) {

                if (!/^[A-Z]{2}$/.test(pair)) {

                    throw new Error(
                        "Each plugboard pair must contain exactly two letters."
                    );

                }

                const [a, b] = pair.split("");

                if (a === b) {

                    throw new Error(
                        "A letter cannot be connected to itself."
                    );

                }

                if (used.has(a) || used.has(b)) {

                    throw new Error(
                        "A plugboard letter cannot be reused."
                    );

                }

                used.add(a);
                used.add(b);

                this.mapping.set(a, b);
                this.mapping.set(b, a);

            }

        }


        /**
         * Convert input letter through the plugboard.
         */
        transform(letter) {

            const character =
                String(letter).toUpperCase();

            if (!ALPHABET.includes(character)) {

                throw new Error(
                    "Plugboard accepts alphabetic characters only."
                );

            }

            return this.mapping.get(character) || character;

        }


        /**
         * Check whether a character is connected.
         */
        isConnected(letter) {

            return this.mapping.has(
                String(letter).toUpperCase()
            );

        }


        /**
         * Return all active connections.
         */
        getConnections() {

            const connections = [];

            for (const [a, b] of this.mapping) {

                if (a < b) {
                    connections.push(a + b);
                }

            }

            return connections;

        }


        /**
         * Reset all plugboard connections.
         */
        clear() {

            this.mapping.clear();

        }

    }


    CipherOS.EnigmaPlugboard = EnigmaPlugboard;

})(window);
