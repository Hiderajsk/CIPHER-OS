
/**
 * =========================================================
 * CIPHER OS — ENIGMA SIMULATION CONTROLLER
 * File: js/enigma/enigma-simulation.js
 *
 * Responsibilities:
 * - Connect HTML interface with Enigma engine.
 * - Manage machine configuration.
 * - Generate character-by-character execution steps.
 * - Visualize forward and reverse signal traversal.
 * - Update rotor positions and lampboard.
 * - Control simulation playback.
 *
 * Dependencies:
 * - rotor.js
 * - reflector.js
 * - plugboard.js
 * - stepping-mechanism.js
 * - enigma-engine.js
 * - shared/animation-controller.js
 * - wasm/enigma/enigma.js
 * =========================================================
 */

import {
    AnimationController
} from "../shared/animation-controller.js";


(function (global) {

    "use strict";

    const CipherOS = global.CipherOS =
        global.CipherOS || {};

    const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";


    class EnigmaSimulation {

        constructor() {

            this.engine = new CipherOS.EnigmaEngine();

            this.animation = null;

            this.steps = [];

            this.originalMessage = "";

            this.outputMessage = "";

            this.configuration = null;

            this.rotors = null;

            this.reflector = null;

            this.plugboard = null;

            this.stepper = null;

            this.initialized = false;

            this.elements = {};

        }


        /* =================================================
           01. INITIALIZATION
        ================================================= */

        async initialize() {

            this.cacheElements();

            this.bindEvents();

            this.setStatus(
                "INITIALIZING WEBASSEMBLY",
                false
            );

            try {

                await this.engine.initialize();

                this.applyConfiguration();

                this.setStatus(
                    "WEBASSEMBLY ENGINE ONLINE",
                    true
                );

                this.elements.machineState.textContent =
                    "SYSTEM READY";

                this.initialized = true;

                this.renderInitialState();

            } catch (error) {

                this.setStatus(
                    "ENGINE INITIALIZATION FAILED",
                    false
                );

                this.showError(error.message);

                console.error(
                    "[CIPHER OS] Enigma initialization:",
                    error
                );

            }

        }


        /* =================================================
           02. DOM REFERENCES
        ================================================= */

        cacheElements() {

            const ids = [

                "ens-engine-status",
                "ens-config-error",

                "ens-rotor-left",
                "ens-rotor-middle",
                "ens-rotor-right",

                "ens-reflector",

                "ens-ring-left",
                "ens-ring-middle",
                "ens-ring-right",

                "ens-position-left",
                "ens-position-middle",
                "ens-position-right",

                "ens-plugboard",

                "ens-apply-config",
                "ens-reset-config",

                "ens-input",
                "ens-output",
                "ens-input-count",

                "ens-start",
                "ens-clear",

                "ens-machine-state",

                "ens-wheel-left",
                "ens-wheel-middle",
                "ens-wheel-right",

                "ens-wheel-name-left",
                "ens-wheel-name-middle",
                "ens-wheel-name-right",

                "ens-signal-character",

                "ens-path-input",
                "ens-path-plug-in",

                "ens-path-right-forward",
                "ens-path-middle-forward",
                "ens-path-left-forward",

                "ens-path-reflector",

                "ens-path-left-backward",
                "ens-path-middle-backward",
                "ens-path-right-backward",

                "ens-path-plug-out",
                "ens-path-output",

                "ens-signal-path",

                "ens-lampboard",

                "ens-step-label",
                "ens-step-character",

                "ens-progress-fill",

                "ens-previous",
                "ens-play",
                "ens-pause",
                "ens-next",
                "ens-reset",

                "ens-speed",

                "ens-explanation-index",
                "ens-explanation-title",
                "ens-explanation-text"

            ];

            ids.forEach(id => {

                this.elements[
                    this.toCamelCase(id.replace("ens-", ""))
                ] = document.getElementById(id);

            });

        }


        toCamelCase(value) {

            return value.replace(
                /-([a-z])/g,
                (_, letter) => letter.toUpperCase()
            );

        }


        /* =================================================
           03. EVENT LISTENERS
        ================================================= */

        bindEvents() {

            const e = this.elements;

            e.applyConfig.addEventListener(
                "click",
                () => this.handleConfiguration()
            );

            e.resetConfig.addEventListener(
                "click",
                () => this.resetDefaults()
            );

            e.start.addEventListener(
                "click",
                () => this.startSimulation()
            );

            e.clear.addEventListener(
                "click",
                () => this.clearMessage()
            );

            e.previous.addEventListener(
                "click",
                () => this.animation?.previous()
            );

            e.play.addEventListener(
                "click",
                () => this.play()
            );

            e.pause.addEventListener(
                "click",
                () => this.animation?.pause()
            );

            e.next.addEventListener(
                "click",
                () => this.animation?.next()
            );

            e.reset.addEventListener(
                "click",
                () => this.resetSimulation()
            );

            e.speed.addEventListener(
                "change",
                () => this.changeSpeed()
            );

            e.input.addEventListener(
                "input",
                () => {

                    e.inputCount.textContent =
                        `${e.input.value.length} CHARACTERS`;

                }
            );

        }


        /* =================================================
           04. CONFIGURATION
        ================================================= */

        readConfiguration() {

            const e = this.elements;

            return {

                leftRotor: e.rotorLeft.value,

                middleRotor: e.rotorMiddle.value,

                rightRotor: e.rotorRight.value,

                reflector: e.reflector.value,

                positions:
                    e.positionLeft.value +
                    e.positionMiddle.value +
                    e.positionRight.value,

                rings: {

                    left: Number(e.ringLeft.value),

                    middle: Number(e.ringMiddle.value),

                    right: Number(e.ringRight.value)

                },

                plugboard: e.plugboard.value.trim()

            };

        }


        validateConfiguration(config) {

            const rotors = [

                config.leftRotor,

                config.middleRotor,

                config.rightRotor

            ];

            if (new Set(rotors).size !== 3) {

                throw new Error(
                    "Please select three different rotors."
                );

            }

            if (!/^[A-Z]{3}$/.test(
                config.positions.toUpperCase()
            )) {

                throw new Error(
                    "All initial rotor positions must be letters A-Z."
                );

            }

            Object.values(config.rings).forEach(value => {

                if (!Number.isInteger(value) ||
                    value < 1 ||
                    value > 26) {

                    throw new Error(
                        "Ring settings must be between 1 and 26."
                    );

                }

            });

        }


        handleConfiguration() {

            try {

                this.stopAnimation();

                const config =
                    this.readConfiguration();

                this.validateConfiguration(config);

                this.applyConfiguration(config);

                this.elements.configError.textContent = "";

                this.elements.machineState.textContent =
                    "CONFIGURATION APPLIED";

                this.renderInitialState();

            } catch (error) {

                this.showError(error.message);

            }

        }


        applyConfiguration(config = null) {

            config = config || this.readConfiguration();

            this.validateConfiguration(config);

            // Configure actual C++ WebAssembly engine.
            this.engine.configure(config);

            this.configuration = config;

            // Build JavaScript visualization components.
            this.rotors = {

                left: new CipherOS.EnigmaRotor(
                    config.leftRotor,
                    config.positions[0],
                    config.rings.left
                ),

                middle: new CipherOS.EnigmaRotor(
                    config.middleRotor,
                    config.positions[1],
                    config.rings.middle
                ),

                right: new CipherOS.EnigmaRotor(
                    config.rightRotor,
                    config.positions[2],
                    config.rings.right
                )

            };

            this.reflector =
                new CipherOS.EnigmaReflector(
                    config.reflector
                );

            this.plugboard =
                new CipherOS.EnigmaPlugboard(
                    config.plugboard
                );

            this.stepper =
                new CipherOS.EnigmaSteppingMechanism(
                    this.rotors.left,
                    this.rotors.middle,
                    this.rotors.right
                );

            this.updateRotorNames();

        }


        /* =================================================
           05. DEFAULT CONFIGURATION
        ================================================= */

        resetDefaults() {

            this.stopAnimation();

            const e = this.elements;

            e.rotorLeft.value = "I";
            e.rotorMiddle.value = "II";
            e.rotorRight.value = "III";

            e.reflector.value = "B";

            e.ringLeft.value = "1";
            e.ringMiddle.value = "1";
            e.ringRight.value = "1";

            e.positionLeft.value = "A";
            e.positionMiddle.value = "A";
            e.positionRight.value = "A";

            e.plugboard.value = "";

            try {

                this.applyConfiguration();

                this.renderInitialState();

                this.showError("");

                this.elements.machineState.textContent =
                    "DEFAULT CONFIGURATION RESTORED";

            } catch (error) {

                this.showError(error.message);

            }

        }


        /* =================================================
           06. SIMULATION GENERATION
        ================================================= */

        startSimulation() {

            if (!this.initialized) {

                this.showError(
                    "Enigma engine is not ready."
                );

                return;

            }

            try {

                this.stopAnimation();

                const message =
                    this.elements.input.value;

                if (!message.trim()) {

                    throw new Error(
                        "Please enter a message first."
                    );

                }

                if (message.length > 100) {

                    throw new Error(
                        "Maximum message length is 100 characters."
                    );

                }

                // Restore configured starting positions.
                this.applyConfiguration();

                this.originalMessage = message;

                this.outputMessage = "";

                this.steps = [];

                // Step zero represents the initial machine state.
                this.steps.push({

                    type: "initial",

                    output: "",

                    positions:
                        this.stepper.getPositions(),

                    explanation: {

                        title: "Machine initialized",

                        text:
                            "The Enigma machine is configured. " +
                            "The three rotors, reflector, ring settings " +
                            "and plugboard are ready for processing."

                    }

                });


                // Generate every character execution step.
                for (let i = 0; i < message.length; i++) {

                    const inputCharacter = message[i];

                    if (!/[A-Za-z]/.test(inputCharacter)) {

                        // C++ preserves non-alphabetic characters
                        // and does not advance the rotors.
                        const output =
                            this.engine.processCharacter(
                                inputCharacter
                            );

                        this.outputMessage += output;

                        this.steps.push({

                            type: "separator",

                            index: i,

                            input: inputCharacter,

                            output,

                            positions:
                                this.stepper.getPositions(),

                            explanation: {

                                title: "Non-alphabetic character",

                                text:
                                    "This character is preserved. " +
                                    "The Enigma rotors do not advance " +
                                    "for spaces, numbers or punctuation."

                            }

                        });

                        continue;

                    }


                    // Enigma steps before processing a letter.
                    const stepping =
                        this.stepper.step();


                    // Generate the educational signal path.
                    const trace =
                        this.traceSignal(inputCharacter);


                    // Actual encrypted character from C++.
                    const output =
                        this.engine.processCharacter(
                            inputCharacter
                        );


                    // Verify the educational trace matches WASM.
                    if (
                        output.toUpperCase() !==
                        trace.output
                    ) {

                        throw new Error(
                            "Signal-path verification failed. " +
                            "Check rotor, reflector and ring calculations."
                        );

                    }

                    this.outputMessage += output;

                    this.steps.push({

                        type: "character",

                        index: i,

                        input: inputCharacter,

                        output,

                        positions:
                            this.stepper.getPositions(),

                        stepping,

                        trace,

                        explanation: {

                            title:
                                `Character ${inputCharacter} encrypted`,

                            text:
                                `The input ${inputCharacter.toUpperCase()} ` +
                                `passed through the plugboard, right rotor, ` +
                                `middle rotor and left rotor. The reflector ` +
                                `reversed the signal, which returned through ` +
                                `the three rotors and the plugboard. ` +
                                `The resulting character is ${output.toUpperCase()}.`

                        }

                    });

                }


                // Display the complete output immediately.
                this.elements.output.value =
                    this.outputMessage;


                this.initializeAnimation();

                this.elements.machineState.textContent =
                    "SIMULATION GENERATED";

                this.showError("");

            } catch (error) {

                this.showError(error.message);

                console.error(
                    "[CIPHER OS] Simulation error:",
                    error
                );

            }

        }


        /* =================================================
           07. SIGNAL PATH CALCULATION
        ================================================= */

        traceSignal(character) {

            const toIndex = letter =>
                ALPHABET.indexOf(letter.toUpperCase());

            const toLetter = index =>
                ALPHABET[
                    ((index % 26) + 26) % 26
                ];

            const path = {};

            const input = character.toUpperCase();

            path.input = input;


            // -------------------------------------------------
            // 1. Keyboard to plugboard.
            // -------------------------------------------------

            let value = toIndex(input);

            let letter = this.plugboard.transform(
                toLetter(value)
            );

            path.plugboardIn = letter;

            value = toIndex(letter);


            // -------------------------------------------------
            // 2. Forward through right rotor.
            // -------------------------------------------------

            value = this.rotors.right.encodeForward(value);

            path.rightForward = toLetter(value);


            // -------------------------------------------------
            // 3. Forward through middle rotor.
            // -------------------------------------------------

            value = this.rotors.middle.encodeForward(value);

            path.middleForward = toLetter(value);


            // -------------------------------------------------
            // 4. Forward through left rotor.
            // -------------------------------------------------

            value = this.rotors.left.encodeForward(value);

            path.leftForward = toLetter(value);


            // -------------------------------------------------
            // 5. Reflector.
            // -------------------------------------------------

            value = this.reflector.reflect(value);

            path.reflector = toLetter(value);


            // -------------------------------------------------
            // 6. Backward through left rotor.
            // -------------------------------------------------

            value = this.rotors.left.encodeBackward(value);

            path.leftBackward = toLetter(value);


            // -------------------------------------------------
            // 7. Backward through middle rotor.
            // -------------------------------------------------

            value = this.rotors.middle.encodeBackward(value);

            path.middleBackward = toLetter(value);


            // -------------------------------------------------
            // 8. Backward through right rotor.
            // -------------------------------------------------

            value = this.rotors.right.encodeBackward(value);

            path.rightBackward = toLetter(value);


            // -------------------------------------------------
            // 9. Final plugboard.
            // -------------------------------------------------

            letter = this.plugboard.transform(
                toLetter(value)
            );

            path.plugboardOut = letter;

            path.output = letter;


            return path;

        }


        /* =================================================
           08. ANIMATION CONTROLLER
        ================================================= */

        initializeAnimation() {

            this.stopAnimation();

            const interval =
                Number(this.elements.speed.value) || 1000;

            this.animation = new AnimationController({

                totalSteps: this.steps.length,

                interval,

                onStep: index => {

                    this.renderStep(index);

                },

                onStateChange: playing => {

                    this.updatePlaybackButtons(playing);

                }

            });


            this.animation.reset();

            this.renderStep(0);

        }


        stopAnimation() {

            if (this.animation) {

                this.animation.destroy();

                this.animation = null;

            }

        }


        play() {

            if (!this.animation) {
                return;
            }

            if (
                this.animation.currentStep >=
                this.animation.totalSteps - 1
            ) {

                this.animation.reset();

            }

            this.animation.play();

        }


        changeSpeed() {

            if (!this.animation) {
                return;
            }

            const currentStep =
                this.animation.currentStep;

            this.animation.pause();

            this.animation.interval =
                Number(this.elements.speed.value) || 1000;

            this.animation.currentStep = currentStep;

            this.renderStep(currentStep);

        }


        updatePlaybackButtons(playing) {

            this.elements.play.disabled = playing;

            this.elements.pause.disabled = !playing;

            this.elements.next.disabled = playing;

            this.elements.previous.disabled = playing;

            this.elements.machineState.textContent =
                playing ? "SIMULATION PLAYING" : "SIMULATION PAUSED";

        }


        /* =================================================
           09. RENDER ANIMATION STEP
        ================================================= */

        renderStep(index) {

            const step = this.steps[index];

            if (!step) {
                return;
            }

            const totalCharacters =
                Math.max(0, this.steps.length - 1);

            const processedCharacters =
                Math.max(0, index);

            this.elements.stepLabel.textContent =
                `STEP ${processedCharacters} / ${totalCharacters}`;

            this.elements.stepCharacter.textContent =
                step.type === "initial"
                    ? "INITIAL MACHINE STATE"
                    : `INPUT: ${step.input}  →  OUTPUT: ${step.output}`;


            const progress =
                totalCharacters === 0
                    ? 0
                    : (processedCharacters / totalCharacters) * 100;

            this.elements.progressFill.style.width =
                `${progress}%`;


            this.updateRotorDisplay(
                step.positions,
                index > 0 &&
                step.type === "character"
            );


            if (step.trace) {

                this.renderSignalPath(step.trace);

                this.highlightLamp(step.output.toUpperCase());

            } else {

                this.clearSignalPath();

                this.clearLamp();

                if (step.type === "initial") {

                    this.elements.signalCharacter.textContent =
                        "INPUT: --";

                } else {

                    this.elements.signalCharacter.textContent =
                        `PRESERVED: ${step.input}`;

                }

            }


            this.renderExplanation(step, index);

        }


        /* =================================================
           10. ROTOR DISPLAY
        ================================================= */

        updateRotorNames() {

            this.elements.wheelNameLeft.textContent =
                `ROTOR ${this.configuration.leftRotor}`;

            this.elements.wheelNameMiddle.textContent =
                `ROTOR ${this.configuration.middleRotor}`;

            this.elements.wheelNameRight.textContent =
                `ROTOR ${this.configuration.rightRotor}`;

        }


        updateRotorDisplay(positions, animate = false) {

            const rotorElements = [

                {
                    current: this.elements.wheelLeft,
                    rotor: this.elements.wheelLeft.parentElement
                },

                {
                    current: this.elements.wheelMiddle,
                    rotor: this.elements.wheelMiddle.parentElement
                },

                {
                    current: this.elements.wheelRight,
                    rotor: this.elements.wheelRight.parentElement
                }

            ];

            const values = [
                positions.left,
                positions.middle,
                positions.right
            ];

            rotorElements.forEach((item, index) => {

                const value = values[index];

                const currentIndex =
                    ALPHABET.indexOf(value);

                item.current.textContent = value;

                const previous =
                    item.rotor.querySelector(
                        ".ens-rotor-previous"
                    );

                const next =
                    item.rotor.querySelector(
                        ".ens-rotor-next"
                    );

                previous.textContent =
                    ALPHABET[
                        (currentIndex + 25) % 26
                    ];

                next.textContent =
                    ALPHABET[
                        (currentIndex + 1) % 26
                    ];

                item.rotor.classList.remove(
                    "rotor-stepped"
                );

                if (animate) {

                    // Reflow allows the pulse to restart.
                    void item.rotor.offsetWidth;

                    item.rotor.classList.add(
                        "rotor-stepped"
                    );

                }

            });

        }


        /* =================================================
           11. SIGNAL PATH VISUALIZATION
        ================================================= */

        renderSignalPath(trace) {

            const e = this.elements;

            const mapping = {

                input: trace.input,

                plugboardIn: trace.plugboardIn,

                rightForward: trace.rightForward,

                middleForward: trace.middleForward,

                leftForward: trace.leftForward,

                reflector: trace.reflector,

                leftBackward: trace.leftBackward,

                middleBackward: trace.middleBackward,

                rightBackward: trace.rightBackward,

                plugboardOut: trace.plugboardOut,

                output: trace.output

            };

            const elementIds = {

                input: e.pathInput,

                plugboardIn: e.pathPlugIn,

                rightForward: e.pathRightForward,

                middleForward: e.pathMiddleForward,

                leftForward: e.pathLeftForward,

                reflector: e.pathReflector,

                leftBackward: e.pathLeftBackward,

                middleBackward: e.pathMiddleBackward,

                rightBackward: e.pathRightBackward,

                plugboardOut: e.pathPlugOut,

                output: e.pathOutput

            };

            Object.entries(mapping).forEach(([key, value]) => {

                elementIds[key].textContent = value;

            });


            e.signalCharacter.textContent =
                `INPUT: ${trace.input}  →  OUTPUT: ${trace.output}`;


            const nodes = [
                ...e.signalPath.querySelectorAll(
                    ".ens-signal-node"
                )
            ];

            nodes.forEach(node => {

                node.classList.remove(
                    "active",
                    "completed"
                );

            });

            const stages = [

                "keyboard",

                "plugboard-in",

                "right-forward",

                "middle-forward",

                "left-forward",

                "reflector",

                "left-backward",

                "middle-backward",

                "right-backward",

                "plugboard-out",

                "lampboard"

            ];

            stages.forEach((stage, index) => {

                const node = e.signalPath.querySelector(
                    `[data-stage="${stage}"]`
                );

                if (!node) {
                    return;
                }

                if (index === stages.length - 1) {

                    node.classList.add("active");

                } else {

                    node.classList.add("completed");

                }

            });

        }


        clearSignalPath() {

            const e = this.elements;

            e.signalPath.querySelectorAll(
                ".ens-signal-node"
            ).forEach(node => {

                node.classList.remove(
                    "active",
                    "completed"
                );

            });

            const pathElements = [

                e.pathInput,

                e.pathPlugIn,

                e.pathRightForward,

                e.pathMiddleForward,

                e.pathLeftForward,

                e.pathReflector,

                e.pathLeftBackward,

                e.pathMiddleBackward,

                e.pathRightBackward,

                e.pathPlugOut,

                e.pathOutput

            ];

            pathElements.forEach(element => {

                element.textContent = "--";

            });

        }


        /* =================================================
           12. LAMPBOARD
        ================================================= */

        highlightLamp(letter) {

            this.clearLamp();

            const lamp =
                this.elements.lampboard.querySelector(
                    `[data-letter="${letter}"]`
                );

            if (lamp) {

                lamp.classList.add("lit");

            }

        }


        clearLamp() {

            this.elements.lampboard.querySelectorAll(
                ".lit"
            ).forEach(lamp => {

                lamp.classList.remove("lit");

            });

        }


        /* =================================================
           13. EXPLANATION PANEL
        ================================================= */

        renderExplanation(step, index) {

            const explanation = step.explanation;

            this.elements.explanationIndex.textContent =
                String(index).padStart(2, "0");

            this.elements.explanationTitle.textContent =
                explanation.title;

            this.elements.explanationText.textContent =
                explanation.text;

        }


        /* =================================================
           14. RESET SIMULATION
        ================================================= */

        resetSimulation() {

            if (!this.animation) {
                return;
            }

            this.animation.reset();

            this.clearLamp();

            this.clearSignalPath();

            this.elements.machineState.textContent =
                "SIMULATION RESET";

        }


        renderInitialState() {

            if (!this.rotors) {
                return;
            }

            const positions =
                this.stepper.getPositions();

            this.updateRotorDisplay(positions);

            this.updateRotorNames();

            this.clearSignalPath();

            this.clearLamp();

            this.elements.output.value = "";

            this.elements.stepLabel.textContent =
                "STEP 0 / 0";

            this.elements.stepCharacter.textContent =
                "WAITING FOR INPUT";

            this.elements.progressFill.style.width =
                "0%";

            this.elements.explanationIndex.textContent =
                "00";

            this.elements.explanationTitle.textContent =
                "Machine ready";

            this.elements.explanationText.textContent =
                "The machine has been configured. Enter a message " +
                "and start the simulation to inspect its signal path.";

            this.elements.play.disabled = false;

            this.elements.pause.disabled = true;

            this.elements.next.disabled = true;

            this.elements.previous.disabled = true;

        }


        /* =================================================
           15. CLEAR MESSAGE
        ================================================= */

        clearMessage() {

            this.stopAnimation();

            this.elements.input.value = "";

            this.elements.output.value = "";

            this.elements.inputCount.textContent =
                "0 CHARACTERS";

            this.originalMessage = "";

            this.outputMessage = "";

            this.steps = [];

            this.renderInitialState();

            this.elements.machineState.textContent =
                "MESSAGE CLEARED";

        }


        /* =================================================
           16. STATUS AND ERRORS
        ================================================= */

        setStatus(message, ready) {

            this.elements.engineStatus.textContent =
                message;

            const indicator =
                document.querySelector(
                    ".ens-status-light"
                );

            if (indicator) {

                indicator.classList.toggle(
                    "ready",
                    ready
                );

            }

        }


        showError(message) {

            this.elements.configError.textContent =
                message || "";

        }


        /* =================================================
           17. CLEANUP
        ================================================= */

        destroy() {

            this.stopAnimation();

            this.engine.destroy();

            this.initialized = false;

        }

    }


    /* =====================================================
       APPLICATION STARTUP
    ===================================================== */

    async function startEnigmaSimulation() {

        const simulation =
            new EnigmaSimulation();

        CipherOS.enigmaSimulation = simulation;

        await simulation.initialize();

    }


    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            startEnigmaSimulation,
            { once: true }
        );

    } else {

        startEnigmaSimulation();

    }


})(window);
