
/**
 * =========================================================
 * CIPHER OS — AES SIMULATION CONTROLLER
 * File: js/aes/aes-simulation.js
 *
 * Page 12: AES How It Works
 *
 * Responsibilities:
 * 1. Read plaintext and key inputs.
 * 2. Execute AES-128 through AESEngine.
 * 3. Render the 4 x 4 state matrix.
 * 4. Navigate through encryption steps.
 * 5. Control automatic playback.
 * 6. Display expanded round keys.
 * 7. Display final ciphertext.
 *
 * Dependency:
 * ./aes-engine.js
 * =========================================================
 */

import { AESEngine } from "./aes-engine.js";


/* =========================================================
   01. DOM ELEMENT REFERENCES
========================================================= */

const elements = {

    plaintext: document.getElementById("aes-plaintext"),

    key: document.getElementById("aes-key"),

    start: document.getElementById("aes-start-simulation"),

    reset: document.getElementById("aes-reset-simulation"),

    error: document.getElementById("aes-input-error"),

    matrix: document.getElementById("aes-state-matrix"),

    roundIndicator: document.getElementById("aes-round-indicator"),

    stateLabel: document.getElementById("aes-state-label"),

    currentRound: document.getElementById("aes-current-round"),

    roundType: document.getElementById("aes-round-type"),

    currentOperation: document.getElementById("aes-current-operation"),

    operationCounter: document.getElementById("aes-operation-counter"),

    operationDescription: document.getElementById("aes-operation-description"),

    progressText: document.getElementById("aes-progress-text"),

    progressFill: document.getElementById("aes-progress-fill"),

    previous: document.getElementById("aes-previous-step"),

    next: document.getElementById("aes-next-step"),

    playPause: document.getElementById("aes-play-pause"),

    playbackStatus: document.getElementById("aes-playback-status"),

    playbackSpeed: document.getElementById("aes-playback-speed"),

    operationSymbol: document.getElementById("aes-operation-symbol"),

    operationTitle: document.getElementById("aes-operation-title"),

    operationDetail: document.getElementById("aes-operation-detail"),

    detailRound: document.getElementById("aes-detail-round"),

    detailType: document.getElementById("aes-detail-type"),

    roundKeyDisplay: document.getElementById("aes-round-key-display"),

    ciphertext: document.getElementById("aes-ciphertext"),

    copyCiphertext: document.getElementById("aes-copy-ciphertext"),

    resultStatus: document.getElementById("aes-result-status"),

    pipelineNodes: document.querySelectorAll(
        ".aes-simulation-interface [data-pipeline]"
    )

};


/* =========================================================
   02. SIMULATION STATE
========================================================= */

const simulation = {

    result: null,

    currentStep: 0,

    isPlaying: false,

    playbackTimer: null

};


/* =========================================================
   03. CONSTANTS
========================================================= */

const TOTAL_PIPELINE_STEPS = 41;


/**
 * Maps the current AES operation to the pipeline indicator.
 */
const PIPELINE_MAP = {

    INPUT: "input",

    ADD_ROUND_KEY: "add",

    SUB_BYTES: "sub",

    SHIFT_ROWS: "shift",

    MIX_COLUMNS: "mix",

    FINAL_OUTPUT: "output"

};


/* =========================================================
   04. SAFE DOM HELPERS
========================================================= */

/**
 * Update text without inserting HTML.
 */
function setText(element, value) {

    if (!element) return;

    element.textContent = String(value);
}


/**
 * Format a byte as two uppercase hexadecimal characters.
 */
function formatByte(value) {

    return value
        .toString(16)
        .padStart(2, "0")
        .toUpperCase();
}


/* =========================================================
   05. RENDER STATE MATRIX
========================================================= */

/**
 * Display the current AES state.
 *
 * AES internal storage is column-major.
 * The engine provides a visual matrix in row form.
 *
 * Modified cells are highlighted in amber.
 */
function renderMatrix(step) {

    const matrix = step.matrix;

    const previousStep = simulation.result.steps[
        Math.max(0, simulation.currentStep - 1)
    ];

    const previousMatrix = previousStep.matrix;

    elements.matrix.replaceChildren();

    matrix.forEach((row, rowIndex) => {

        row.forEach((byte, colIndex) => {

            const cell = document.createElement("div");

            cell.className = "aes-state-byte";

            cell.textContent = formatByte(byte);

            cell.dataset.row = rowIndex;
            cell.dataset.column = colIndex;

            const previousByte =
                previousMatrix[rowIndex][colIndex];

            if (
                simulation.currentStep > 0 &&
                previousByte !== byte
            ) {
                cell.classList.add("modified");
            }

            cell.setAttribute(
                "aria-label",
                `Row ${rowIndex + 1}, Column ${colIndex + 1}: ${formatByte(byte)}`
            );

            elements.matrix.appendChild(cell);

        });

    });

}


/* =========================================================
   06. RENDER ROUND INFORMATION
========================================================= */

/**
 * Display the current round and transformation.
 */
function renderRoundInformation(step) {

    const round = step.round;

    setText(
        elements.currentRound,
        String(round).padStart(2, "0")
    );

    setText(
        elements.roundIndicator,
        round === 0
            ? "INITIALIZATION"
            : `ROUND ${round} / 10`
    );

    setText(
        elements.currentOperation,
        step.operation.replaceAll("_", " ")
    );

    setText(
        elements.operationCounter,
        `STEP ${simulation.currentStep + 1} / ${simulation.result.totalSteps}`
    );

    setText(
        elements.roundType,
        round === 0
            ? "INITIALIZATION"
            : round === 10
                ? "FINAL ROUND"
                : "STANDARD ROUND"
    );

    setText(
        elements.stateLabel,
        step.operation.replaceAll("_", " ")
    );

    setText(
        elements.operationDescription,
        step.description
    );

}


/* =========================================================
   07. RENDER TRANSFORMATION DETAILS
========================================================= */

/**
 * Update the educational explanation panel.
 */
function renderOperationDetails(step) {

    setText(
        elements.operationSymbol,
        step.symbol
    );

    setText(
        elements.operationTitle,
        step.title
    );

    setText(
        elements.operationDetail,
        step.description
    );

    setText(
        elements.detailRound,
        String(step.round).padStart(2, "0")
    );

    setText(
        elements.detailType,
        step.operation.replaceAll("_", " ")
    );

}


/* =========================================================
   08. UPDATE PIPELINE INDICATOR
========================================================= */

/**
 * Highlight the current transformation in the pipeline.
 */
function renderPipeline(step) {

    let currentPipeline = PIPELINE_MAP[step.operation];

    if (simulation.currentStep ===
        simulation.result.totalSteps - 1) {

        currentPipeline = "output";
    }

    elements.pipelineNodes.forEach(node => {

        const isActive =
            node.dataset.pipeline === currentPipeline;

        node.classList.toggle("active", isActive);

    });

}


/* =========================================================
   09. RENDER ROUND KEYS
========================================================= */

/**
 * Display all eleven AES-128 round keys.
 *
 * The currently executing round key is highlighted.
 */
function renderRoundKeys(currentRound) {

    elements.roundKeyDisplay.replaceChildren();

    simulation.result.roundKeys.forEach((key, index) => {

        const card = document.createElement("div");

        card.className = "aes-round-key";

        if (index === currentRound) {

            card.classList.add("active");
        }

        const heading = document.createElement("span");

        heading.textContent =
            `ROUND KEY ${String(index).padStart(2, "0")}`;

        const value = document.createElement("code");

        value.textContent =
            AESEngine.utilities.bytesToHex(key);

        card.append(heading, value);

        elements.roundKeyDisplay.appendChild(card);

    });

}


/* =========================================================
   10. UPDATE PROGRESS
========================================================= */

/**
 * Update the encryption progress indicator.
 */
function renderProgress() {

    const total = simulation.result.totalSteps;

    const progress = Math.round(
        ((simulation.currentStep + 1) / total) * 100
    );

    setText(
        elements.progressText,
        `${progress}%`
    );

    elements.progressFill.style.width =
        `${progress}%`;

}


/* =========================================================
   11. RENDER CIPHERTEXT
========================================================= */

/**
 * The ciphertext is displayed only after the final
 * encryption step has been reached.
 */
function renderCiphertext() {

    const isComplete =
        simulation.currentStep ===
        simulation.result.totalSteps - 1;

    if (isComplete) {

        setText(
            elements.ciphertext,
            simulation.result.ciphertextHex
        );

        setText(
            elements.resultStatus,
            "ENCRYPTION COMPLETE — AES-128 CIPHERTEXT GENERATED."
        );

        elements.copyCiphertext.disabled = false;

    } else {

        setText(
            elements.ciphertext,
            "ENCRYPTION IN PROGRESS..."
        );

        setText(
            elements.resultStatus,
            "Navigate through all encryption transformations to reveal the ciphertext."
        );

        elements.copyCiphertext.disabled = true;

    }

}


/* =========================================================
   12. UPDATE NAVIGATION CONTROLS
========================================================= */

/**
 * Enable or disable navigation controls based on
 * the current step.
 */
function updateControls() {

    const hasResult = Boolean(simulation.result);

    const atStart = simulation.currentStep === 0;

    const atEnd = hasResult &&
        simulation.currentStep >=
        simulation.result.totalSteps - 1;

    elements.previous.disabled =
        !hasResult || atStart || simulation.isPlaying;

    elements.next.disabled =
        !hasResult || atEnd || simulation.isPlaying;

    elements.playPause.disabled = !hasResult;

    if (!hasResult) {

        setText(
            elements.playPause,
            "▶ PLAY"
        );

    } else if (simulation.isPlaying) {

        setText(
            elements.playPause,
            "Ⅱ PAUSE"
        );

    } else {

        setText(
            elements.playPause,
            atEnd ? "↻ RESTART" : "▶ PLAY"
        );

    }

}


/* =========================================================
   13. MAIN RENDER FUNCTION
========================================================= */

/**
 * Render every UI section for the current step.
 */
function renderCurrentStep() {

    if (!simulation.result) return;

    const step =
        simulation.result.steps[simulation.currentStep];

    renderMatrix(step);

    renderRoundInformation(step);

    renderOperationDetails(step);

    renderPipeline(step);

    renderRoundKeys(step.round);

    renderProgress();

    renderCiphertext();

    updateControls();

    setText(
        elements.playbackStatus,
        simulation.currentStep ===
        simulation.result.totalSteps - 1
            ? "ENCRYPTION COMPLETED"
            : simulation.isPlaying
                ? "AUTOMATIC EXECUTION ACTIVE"
                : "MANUAL EXECUTION MODE"
    );

}


/* =========================================================
   14. INITIALIZE ENCRYPTION
========================================================= */

/**
 * Validate user input and generate all AES encryption steps.
 */
function initializeSimulation() {

    stopPlayback();

    elements.error.textContent = "";

    try {

        const plaintext = elements.plaintext.value;

        const key = elements.key.value.trim();

        // Execute the actual AES-128 algorithm.
        const result = AESEngine.encrypt(
            plaintext,
            key
        );

        simulation.result = result;

        simulation.currentStep = 0;

        simulation.isPlaying = false;

        // Render initial state.
        renderCurrentStep();

        setText(
            elements.playbackStatus,
            "ENCRYPTION INITIALIZED"
        );

    } catch (error) {

        simulation.result = null;

        simulation.currentStep = 0;

        elements.error.textContent =
            error.message;

        resetVisualization();

    }

}


/* =========================================================
   15. NEXT STEP
========================================================= */

function nextStep() {

    if (!simulation.result || simulation.isPlaying) {
        return;
    }

    if (
        simulation.currentStep <
        simulation.result.totalSteps - 1
    ) {

        simulation.currentStep++;

        renderCurrentStep();

    }

}


/* =========================================================
   16. PREVIOUS STEP
========================================================= */

function previousStep() {

    if (!simulation.result || simulation.isPlaying) {
        return;
    }

    if (simulation.currentStep > 0) {

        simulation.currentStep--;

        renderCurrentStep();

    }

}


/* =========================================================
   17. AUTOMATIC PLAYBACK
========================================================= */

/**
 * Stop the playback timer.
 */
function stopPlayback() {

    if (simulation.playbackTimer !== null) {

        clearInterval(simulation.playbackTimer);

        simulation.playbackTimer = null;
    }

    simulation.isPlaying = false;

    if (elements.playPause) {

        updateControls();
    }

}


/**
 * Start automatic step-by-step execution.
 */
function startPlayback() {

    if (!simulation.result) return;

    if (
        simulation.currentStep >=
        simulation.result.totalSteps - 1
    ) {

        simulation.currentStep = 0;
    }

    stopPlayback();

    simulation.isPlaying = true;

    const speed = Number(
        elements.playbackSpeed.value
    );

    updateControls();

    setText(
        elements.playbackStatus,
        "AUTOMATIC EXECUTION ACTIVE"
    );

    renderCurrentStep();

    simulation.playbackTimer = setInterval(() => {

        if (
            simulation.currentStep >=
            simulation.result.totalSteps - 1
        ) {

            stopPlayback();

            renderCurrentStep();

            setText(
                elements.playbackStatus,
                "ENCRYPTION COMPLETED"
            );

            return;
        }

        simulation.currentStep++;

        renderCurrentStep();

    }, speed);

}


/**
 * Toggle playback.
 */
function togglePlayback() {

    if (!simulation.result) return;

    if (simulation.isPlaying) {

        stopPlayback();

        renderCurrentStep();

        setText(
            elements.playbackStatus,
            "EXECUTION PAUSED"
        );

        return;
    }

    startPlayback();

}


/* =========================================================
   18. RESET VISUALIZATION
========================================================= */

/**
 * Reset the UI to its initial waiting state.
 */
function resetVisualization() {

    stopPlayback();

    simulation.result = null;

    simulation.currentStep = 0;

    elements.matrix.replaceChildren();

    elements.roundKeyDisplay.replaceChildren();

    elements.pipelineNodes.forEach(node => {

        node.classList.toggle(
            "active",
            node.dataset.pipeline === "input"
        );

    });

    setText(
        elements.currentRound,
        "00"
    );

    setText(
        elements.roundIndicator,
        "INITIAL STATE"
    );

    setText(
        elements.currentOperation,
        "INPUT"
    );

    setText(
        elements.operationCounter,
        `STEP 0 / ${TOTAL_PIPELINE_STEPS}`
    );

    setText(
        elements.roundType,
        "INITIALIZATION"
    );

    setText(
        elements.stateLabel,
        "CURRENT STATE"
    );

    setText(
        elements.operationDescription,
        "Enter the plaintext and encryption key, then initialize the simulation."
    );

    setText(
        elements.operationSymbol,
        "AES"
    );

    setText(
        elements.operationTitle,
        "Input Initialization"
    );

    setText(
        elements.operationDetail,
        "The plaintext will be converted into a 4 × 4 AES state matrix."
    );

    setText(
        elements.detailRound,
        "00"
    );

    setText(
        elements.detailType,
        "INPUT"
    );

    setText(
        elements.progressText,
        "0%"
    );

    elements.progressFill.style.width = "0%";

    setText(
        elements.ciphertext,
        "WAITING FOR ENCRYPTION..."
    );

    setText(
        elements.resultStatus,
        "Complete all encryption steps to generate the ciphertext."
    );

    setText(
        elements.playbackStatus,
        "READY TO EXECUTE"
    );

    elements.copyCiphertext.disabled = true;

    elements.previous.disabled = true;

    elements.next.disabled = true;

    elements.playPause.disabled = true;

    setText(
        elements.playPause,
        "▶ PLAY"
    );

}


/* =========================================================
   19. COPY CIPHERTEXT
========================================================= */

/**
 * Copy the final ciphertext to the clipboard.
 */
async function copyCiphertext() {

    if (!simulation.result) return;

    if (
        simulation.currentStep !==
        simulation.result.totalSteps - 1
    ) {
        return;
    }

    try {

        await navigator.clipboard.writeText(
            simulation.result.ciphertextHex
        );

        setText(
            elements.resultStatus,
            "CIPHERTEXT COPIED TO CLIPBOARD."
        );

    } catch (error) {

        setText(
            elements.resultStatus,
            "CLIPBOARD ACCESS FAILED. COPY THE HEX VALUE MANUALLY."
        );

    }

}


/* =========================================================
   20. EVENT LISTENERS
========================================================= */

/**
 * Start AES simulation.
 */
elements.start.addEventListener(
    "click",
    initializeSimulation
);


/**
 * Reset simulation.
 */
elements.reset.addEventListener(
    "click",
    () => {

        elements.error.textContent = "";

        resetVisualization();

    }
);


/**
 * Move forward.
 */
elements.next.addEventListener(
    "click",
    nextStep
);


/**
 * Move backward.
 */
elements.previous.addEventListener(
    "click",
    previousStep
);


/**
 * Play / pause.
 */
elements.playPause.addEventListener(
    "click",
    togglePlayback
);


/**
 * Copy ciphertext.
 */
elements.copyCiphertext.addEventListener(
    "click",
    copyCiphertext
);


/**
 * Restart playback when speed changes during execution.
 */
elements.playbackSpeed.addEventListener(
    "change",
    () => {

        if (simulation.isPlaying) {

            stopPlayback();

            startPlayback();

        }

    }
);


/**
 * Stop playback when the page is about to be unloaded.
 */
window.addEventListener(
    "pagehide",
    stopPlayback
);


/* =========================================================
   21. INITIALIZATION
========================================================= */

resetVisualization();

console.info(
    "[CIPHER OS] AES-128 simulation controller initialized."
);
