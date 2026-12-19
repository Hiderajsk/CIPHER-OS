
/**
 * =========================================================
 * CIPHER OS — ENIGMA APPLICATION CONTROLLER
 * File: js/enigma/enigma-ui.js
 *
 * Responsibilities:
 * 1. Initialize the Enigma WebAssembly engine.
 * 2. Read and validate machine configuration.
 * 3. Apply rotor, reflector, ring and plugboard settings.
 * 4. Encrypt and decrypt messages.
 * 5. Update rotor positions and machine information.
 * 6. Handle clipboard and interface operations.
 *
 * Actual encryption is performed by the existing C++
 * WebAssembly implementation.
 *
 * Dependencies:
 * - wasm/enigma/enigma.js
 * - enigma-engine.js
 * - Existing CIPHER OS desktop scripts
 * =========================================================
 */

(function (global) {

    "use strict";

    const CipherOS = global.CipherOS =
        global.CipherOS || {};


    class EnigmaApplication {

        constructor() {

            this.engine = null;

            this.initialized = false;
            this.busy = false;

            this.configuration = null;

            this.processedCharacters = 0;

            this.elements = {};

        }


        /* =================================================
           01. INITIALIZATION
        ================================================= */

        async initialize() {

            this.cacheElements();

            this.bindEvents();

            this.updateInputCount();

            this.setSystemStatus(
                "INITIALIZING",
                false
            );

            try {

                this.engine = new CipherOS.EnigmaEngine();

                await this.engine.initialize();

                this.initialized = true;

                this.applyConfiguration();

                this.setSystemStatus(
                    "SYSTEM ONLINE",
                    true
                );

                this.setMachineState("READY");

                this.showStatus(
                    "Enigma WebAssembly engine initialized successfully.",
                    false
                );

            } catch (error) {

                this.initialized = false;

                this.setSystemStatus(
                    "ENGINE ERROR",
                    false
                );

                this.setMachineState("OFFLINE");

                this.showStatus(
                    error.message,
                    true
                );

                console.error(
                    "[CIPHER OS] Enigma initialization failed:",
                    error
                );

            }

        }


        /* =================================================
           02. DOM ELEMENT REFERENCES
        ================================================= */

        cacheElements() {

            const ids = [

                "ena-system-status",
                "ena-machine-state",

                "ena-left-rotor",
                "ena-middle-rotor",
                "ena-right-rotor",

                "ena-reflector",

                "ena-ring-left",
                "ena-ring-middle",
                "ena-ring-right",

                "ena-positions",
                "ena-plugboard",

                "ena-left-name",
                "ena-middle-name",
                "ena-right-name",

                "ena-left-position",
                "ena-middle-position",
                "ena-right-position",

                "ena-active-reflector",
                "ena-active-plugboard",
                "ena-character-count",

                "ena-input",
                "ena-output",

                "ena-input-count",
                "ena-output-count",

                "ena-message-status",

                "ena-plugboard-display",

                "ena-encrypt",
                "ena-decrypt",

                "ena-apply-config",
                "ena-reset-config",

                "ena-clear-input",
                "ena-copy-output",
                "ena-clear-all"

            ];

            ids.forEach(id => {

                this.elements[id] =
                    document.getElementById(id);

            });

        }


        /* =================================================
           03. EVENT LISTENERS
        ================================================= */

        bindEvents() {

            const el = this.elements;

            el["ena-apply-config"].addEventListener(
                "click",
                () => this.applyConfiguration()
            );

            el["ena-reset-config"].addEventListener(
                "click",
                () => this.resetConfiguration()
            );

            el["ena-encrypt"].addEventListener(
                "click",
                () => this.processMessage("encrypt")
            );

            el["ena-decrypt"].addEventListener(
                "click",
                () => this.processMessage("decrypt")
            );

            el["ena-clear-input"].addEventListener(
                "click",
                () => this.clearInput()
            );

            el["ena-copy-output"].addEventListener(
                "click",
                () => this.copyOutput()
            );

            el["ena-clear-all"].addEventListener(
                "click",
                () => this.clearAll()
            );


            // Update input character count.
            el["ena-input"].addEventListener(
                "input",
                () => this.updateInputCount()
            );


            // Keep the initial rotor positions alphabetic.
            el["ena-positions"].addEventListener(
                "input",
                event => {

                    const input = event.target;

                    input.value = input.value
                        .toUpperCase()
                        .replace(/[^A-Z]/g, "")
                        .slice(0, 3);

                }
            );


            // Plugboard preview.
            el["ena-plugboard"].addEventListener(
                "input",
                () => {

                    try {

                        const config =
                            new CipherOS.EnigmaPlugboard(
                                el["ena-plugboard"].value
                            );

                        this.renderPlugboard(
                            config.getConnections()
                        );

                    } catch (error) {

                        this.renderPlugboard([]);

                    }

                }
            );


            // Keyboard shortcut: Ctrl + Enter to encrypt.
            el["ena-input"].addEventListener(
                "keydown",
                event => {

                    if (
                        event.ctrlKey &&
                        event.key === "Enter"
                    ) {

                        event.preventDefault();

                        this.processMessage("encrypt");

                    }

                }
            );

        }


        /* =================================================
           04. READ MACHINE CONFIGURATION
        ================================================= */

        readConfiguration() {

            const el = this.elements;

            const leftRotor =
                el["ena-left-rotor"].value;

            const middleRotor =
                el["ena-middle-rotor"].value;

            const rightRotor =
                el["ena-right-rotor"].value;

            const reflector =
                el["ena-reflector"].value;

            const positions =
                el["ena-positions"].value
                    .trim()
                    .toUpperCase();

            const rings = {

                left: Number(
                    el["ena-ring-left"].value
                ),

                middle: Number(
                    el["ena-ring-middle"].value
                ),

                right: Number(
                    el["ena-ring-right"].value
                )

            };

            const plugboard =
                el["ena-plugboard"].value
                    .trim()
                    .toUpperCase();


            // All three rotors must be different.
            if (
                new Set([
                    leftRotor,
                    middleRotor,
                    rightRotor
                ]).size !== 3
            ) {

                throw new Error(
                    "Select three different rotors."
                );

            }


            // Validate initial positions.
            if (!/^[A-Z]{3}$/.test(positions)) {

                throw new Error(
                    "Enter exactly three alphabetic rotor positions."
                );

            }


            // Validate ring settings.
            for (const [name, value] of Object.entries(rings)) {

                if (
                    !Number.isInteger(value) ||
                    value < 1 ||
                    value > 26
                ) {

                    throw new Error(
                        `${name.toUpperCase()} ring setting must be between 1 and 26.`
                    );

                }

            }


            // Validate plugboard through the existing module.
            const plugboardValidator =
                new CipherOS.EnigmaPlugboard(plugboard);


            return {

                leftRotor,
                middleRotor,
                rightRotor,

                reflector,

                positions,

                rings,

                plugboard,

                plugboardPairs:
                    plugboardValidator.getConnections()

            };

        }


        /* =================================================
           05. APPLY CONFIGURATION
        ================================================= */

        applyConfiguration() {

            if (!this.initialized) {

                this.showStatus(
                    "The Enigma engine is not ready.",
                    true
                );

                return false;

            }

            try {

                const config =
                    this.readConfiguration();


                // Configure the existing C++ machine.
                this.engine.configure(config);

                this.configuration = config;


                // Reset processed character counter.
                this.processedCharacters = 0;


                // Update machine display.
                this.updateRotorDisplay(
                    config.positions
                );

                this.updateMachineInformation(
                    config
                );


                this.elements["ena-character-count"]
                    .textContent = "00";


                this.setMachineState("CONFIGURED");

                this.showStatus(
                    "Machine configuration applied successfully.",
                    false
                );

                return true;

            } catch (error) {

                this.showStatus(
                    error.message,
                    true
                );

                console.error(
                    "[CIPHER OS] Configuration error:",
                    error
                );

                return false;

            }

        }


        /* =================================================
           06. RESET CONFIGURATION
        ================================================= */

        resetConfiguration() {

            const el = this.elements;

            el["ena-left-rotor"].value = "III";
            el["ena-middle-rotor"].value = "I";
            el["ena-right-rotor"].value = "II";

            el["ena-reflector"].value = "B";

            el["ena-ring-left"].value = "1";
            el["ena-ring-middle"].value = "1";
            el["ena-ring-right"].value = "1";

            el["ena-positions"].value = "AAA";

            el["ena-plugboard"].value = "";

            this.renderPlugboard([]);

            this.processedCharacters = 0;

            if (this.initialized) {

                this.applyConfiguration();

            }

        }


        /* =================================================
           07. MESSAGE ENCRYPTION / DECRYPTION
        ================================================= */

        processMessage(operation) {

            if (!this.initialized || !this.engine) {

                this.showStatus(
                    "WebAssembly engine is unavailable.",
                    true
                );

                return;

            }

            if (this.busy) {
                return;
            }

            const input =
                this.elements["ena-input"].value;

            if (!input.trim()) {

                this.showStatus(
                    "Enter a message before processing.",
                    true
                );

                return;

            }


            try {

                this.busy = true;

                this.setButtonsDisabled(true);


                // Read the latest machine configuration.
                const config =
                    this.readConfiguration();


                // Every message starts from the configured
                // initial rotor positions.
                this.engine.configure(config);

                this.configuration = config;


                // C++ processes the complete message.
                // Enigma is reciprocal: the same operation
                // encrypts plaintext and decrypts ciphertext.
                const output =
                    this.engine.processMessage(input);


                // Read the final rotor positions.
                const finalPositions =
                    this.engine.getPositions();


                // Update the result.
                this.elements["ena-output"].value =
                    output;

                this.elements["ena-output-count"]
                    .textContent =
                    `${output.length} CHARACTERS`;


                // Update rotor display.
                this.updateRotorDisplay(
                    finalPositions
                );


                // Update machine information.
                this.updateMachineInformation(config);


                // Count alphabetic characters processed.
                const alphabeticCharacters =
                    (input.match(/[a-z]/gi) || []).length;

                this.processedCharacters +=
                    alphabeticCharacters;

                this.elements["ena-character-count"]
                    .textContent =
                    String(this.processedCharacters).padStart(2, "0");


                this.setMachineState(
                    operation === "encrypt"
                        ? "ENCRYPTION COMPLETE"
                        : "DECRYPTION COMPLETE"
                );


                this.showStatus(
                    operation === "encrypt"
                        ? "Message encrypted successfully using the configured Enigma machine."
                        : "Message decrypted successfully using the configured Enigma machine.",
                    false
                );


            } catch (error) {

                this.showStatus(
                    error.message,
                    true
                );

                console.error(
                    "[CIPHER OS] Message processing error:",
                    error
                );

            } finally {

                this.busy = false;

                this.setButtonsDisabled(false);

            }

        }


        /* =================================================
           08. ROTOR DISPLAY
        ================================================= */

        updateRotorDisplay(positions) {

            let value = positions;

            // The C++ method returns a three-character string.
            // Some Embind configurations may expose it as
            // another string-like value.
            value = String(value).toUpperCase();

            if (!/^[A-Z]{3}$/.test(value)) {

                console.warn(
                    "[CIPHER OS] Invalid rotor position:",
                    positions
                );

                return;

            }

            this.elements["ena-left-position"]
                .textContent = value[0];

            this.elements["ena-middle-position"]
                .textContent = value[1];

            this.elements["ena-right-position"]
                .textContent = value[2];

        }


        /* =================================================
           09. MACHINE INFORMATION
        ================================================= */

        updateMachineInformation(config) {

            const el = this.elements;

            el["ena-left-name"].textContent =
                `ROTOR ${config.leftRotor}`;

            el["ena-middle-name"].textContent =
                `ROTOR ${config.middleRotor}`;

            el["ena-right-name"].textContent =
                `ROTOR ${config.rightRotor}`;

            el["ena-active-reflector"].textContent =
                config.reflector;

            el["ena-active-plugboard"].textContent =
                String(
                    config.plugboardPairs.length
                ).padStart(2, "0");


            this.renderPlugboard(
                config.plugboardPairs
            );

        }


        /* =================================================
           10. PLUGBOARD VISUALIZATION
        ================================================= */

        renderPlugboard(pairs) {

            const container =
                this.elements["ena-plugboard-display"];

            container.replaceChildren();

            if (!pairs || pairs.length === 0) {

                const empty =
                    document.createElement("span");

                empty.className = "ena-empty-state";

                empty.textContent =
                    "NO PLUGBOARD CONNECTIONS CONFIGURED";

                container.appendChild(empty);

                return;

            }


            pairs.forEach(pair => {

                const item =
                    document.createElement("div");

                item.className = "ena-plug-pair";

                const first =
                    document.createElement("span");

                first.textContent = pair[0];

                const arrow =
                    document.createElement("span");

                arrow.className = "ena-plug-arrow";
                arrow.textContent = "↔";

                const second =
                    document.createElement("span");

                second.textContent = pair[1];

                item.append(
                    first,
                    arrow,
                    second
                );

                container.appendChild(item);

            });

        }


        /* =================================================
           11. INPUT COUNTER
        ================================================= */

        updateInputCount() {

            const input =
                this.elements["ena-input"].value;

            this.elements["ena-input-count"]
                .textContent =
                `${input.length} CHARACTERS`;

        }


        /* =================================================
           12. CLIPBOARD
        ================================================= */

        async copyOutput() {

            const output =
                this.elements["ena-output"].value;

            if (!output) {

                this.showStatus(
                    "There is no output to copy.",
                    true
                );

                return;

            }

            try {

                await navigator.clipboard.writeText(
                    output
                );

                this.showStatus(
                    "Output copied to clipboard.",
                    false
                );

            } catch (error) {

                // Fallback for browsers where clipboard
                // access is restricted.
                const textarea =
                    this.elements["ena-output"];

                textarea.focus();
                textarea.select();

                try {

                    const copied =
                        document.execCommand("copy");

                    if (!copied) {
                        throw new Error("Copy operation failed.");
                    }

                    this.showStatus(
                        "Output copied to clipboard.",
                        false
                    );

                } catch (fallbackError) {

                    this.showStatus(
                        "Clipboard access failed. Select and copy the output manually.",
                        true
                    );

                }

            }

        }


        /* =================================================
           13. CLEAR OPERATIONS
        ================================================= */

        clearInput() {

            this.elements["ena-input"].value = "";

            this.updateInputCount();

            this.showStatus(
                "Input message cleared.",
                false
            );

        }


        clearAll() {

            this.elements["ena-input"].value = "";
            this.elements["ena-output"].value = "";

            this.elements["ena-output-count"]
                .textContent = "0 CHARACTERS";

            this.processedCharacters = 0;

            this.updateInputCount();

            this.elements["ena-character-count"]
                .textContent = "00";


            if (this.configuration && this.initialized) {

                this.engine.reset();

                this.updateRotorDisplay(
                    this.engine.getPositions()
                );

                this.setMachineState("READY");

            }

            this.clearStatus();

        }


        /* =================================================
           14. STATUS MANAGEMENT
        ================================================= */

        showStatus(message, isError = false) {

            const element =
                this.elements["ena-message-status"];

            element.textContent = message;

            element.hidden = false;

            element.classList.toggle(
                "error",
                isError
            );

        }


        clearStatus() {

            const element =
                this.elements["ena-message-status"];

            element.textContent = "";

            element.hidden = true;

            element.classList.remove("error");

        }


        setSystemStatus(message, online) {

            const element =
                this.elements["ena-system-status"];

            element.textContent = message;

            const dot =
                element.parentElement.querySelector(
                    ".ena-status-dot"
                );

            if (dot) {

                dot.style.background =
                    online ? "#39ff9c" : "#ff5268";

                dot.style.boxShadow =
                    online
                        ? "0 0 9px #39ff9c"
                        : "0 0 9px #ff5268";

            }

        }


        setMachineState(message) {

            this.elements["ena-machine-state"]
                .textContent = message;

        }


        /* =================================================
           15. BUTTON STATE
        ================================================= */

        setButtonsDisabled(disabled) {

            const ids = [
                "ena-encrypt",
                "ena-decrypt",
                "ena-apply-config",
                "ena-reset-config"
            ];

            ids.forEach(id => {

                this.elements[id].disabled =
                    disabled;

            });

        }

    }


    /* =====================================================
       16. APPLICATION STARTUP
    ===================================================== */

    function startEnigmaApplication() {

        const workspace =
            document.getElementById("desktop-workspace");

        if (
            !workspace ||
            !workspace.querySelector(".ena-app")
        ) {

            return;

        }

        // Prevent duplicate initialization.
        if (CipherOS.enigmaApplication) {
            return;
        }

        const application =
            new EnigmaApplication();

        CipherOS.enigmaApplication =
            application;

        application.initialize();

    }


    // The script is loaded at the end of application.html.
    // This also supports delayed initialization.
    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            startEnigmaApplication,
            { once: true }
        );

    } else {

        startEnigmaApplication();

    }


    // Export the controller for debugging and integration.
    CipherOS.EnigmaApplication =
        EnigmaApplication;


})(window);
