
/**
 * =========================================================
 * CIPHER OS — ENIGMA STEPPING MECHANISM
 * File: js/enigma/stepping-mechanism.js
 *
 * Responsibilities:
 * - Advance the right rotor on each alphabetic keypress.
 * - Detect middle and right rotor notch positions.
 * - Implement the historical double-stepping mechanism.
 *
 * The checks are performed BEFORE stepping.
 * =========================================================
 */

(function (global) {

    "use strict";

    const CipherOS = global.CipherOS =
        global.CipherOS || {};


    class EnigmaSteppingMechanism {

        constructor(leftRotor, middleRotor, rightRotor) {

            this.left = leftRotor;
            this.middle = middleRotor;
            this.right = rightRotor;

        }


        /**
         * Step the three-rotor assembly.
         *
         * Historical behavior:
         *
         * 1. Middle rotor at notch:
         *    Left and middle rotors step.
         *
         * 2. Right rotor at notch:
         *    Middle rotor steps.
         *
         * 3. Right rotor always steps.
         *
         * This creates the double-stepping effect.
         */
        step() {

            const middleAtNotch =
                this.middle.atNotch();

            const rightAtNotch =
                this.right.atNotch();


            // Middle rotor notch advances left rotor.
            if (middleAtNotch) {

                this.left.step();

            }


            // Either notch advances middle rotor.
            if (middleAtNotch || rightAtNotch) {

                this.middle.step();

            }


            // Right rotor always advances.
            this.right.step();


            return {

                left: this.left.getPositionLetter(),

                middle: this.middle.getPositionLetter(),

                right: this.right.getPositionLetter(),

                middleAtNotch,

                rightAtNotch,

                leftStepped: middleAtNotch,

                middleStepped:
                    middleAtNotch || rightAtNotch,

                rightStepped: true

            };

        }


        /**
         * Get the current rotor positions.
         */
        getPositions() {

            return {

                left: this.left.getPositionLetter(),

                middle: this.middle.getPositionLetter(),

                right: this.right.getPositionLetter()

            };

        }

    }


    CipherOS.EnigmaSteppingMechanism =
        EnigmaSteppingMechanism;

})(window);
