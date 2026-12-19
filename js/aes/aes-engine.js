
/**
 * =========================================================
 * CIPHER OS — AES-128 ENGINE
 * File: js/aes/aes-engine.js
 *
 * Purpose:
 * Implements the AES-128 encryption algorithm and exposes
 * intermediate transformation states for visualization.
 *
 * AES-128 specifications:
 * - Block size: 128 bits (16 bytes)
 * - Key size: 128 bits (16 bytes)
 * - Number of rounds: 10
 * - State matrix: 4 x 4 bytes
 *
 * This engine is intended for educational simulation.
 * Practical file encryption should use Web Crypto API.
 * =========================================================
 */


/* =========================================================
   01. AES CONSTANTS
========================================================= */

const BLOCK_SIZE = 16;
const KEY_SIZE = 16;
const NUMBER_OF_ROUNDS = 10;


/* =========================================================
   02. GALOIS FIELD ARITHMETIC
========================================================= */

/**
 * Multiply two bytes in GF(2^8).
 *
 * AES uses polynomial arithmetic modulo:
 *
 * x^8 + x^4 + x^3 + x + 1
 *
 * represented by 0x11B.
 */
function gfMultiply(a, b) {

    let result = 0;

    a &= 0xFF;
    b &= 0xFF;

    while (b > 0) {

        if (b & 1) {
            result ^= a;
        }

        const highBit = a & 0x80;

        a = (a << 1) & 0xFF;

        if (highBit) {
            a ^= 0x1B;
        }

        b >>= 1;
    }

    return result & 0xFF;
}


/**
 * Calculate multiplicative inverse in GF(2^8).
 *
 * For non-zero bytes:
 * a^-1 = a^254
 *
 * Zero maps to zero for AES S-box construction.
 */
function gfInverse(value) {

    if (value === 0) {
        return 0;
    }

    let result = 1;
    let base = value;
    let exponent = 254;

    while (exponent > 0) {

        if (exponent & 1) {
            result = gfMultiply(result, base);
        }

        base = gfMultiply(base, base);

        exponent >>= 1;
    }

    return result;
}


/* =========================================================
   03. S-BOX GENERATION
========================================================= */

/**
 * Rotate an 8-bit value left.
 */
function rotateByte(value, amount) {

    return (
        (value << amount) |
        (value >>> (8 - amount))
    ) & 0xFF;
}


/**
 * Generate the AES substitution box using:
 *
 * 1. Multiplicative inverse in GF(2^8).
 * 2. AES affine transformation.
 *
 * Generating the table avoids maintaining a separate
 * hardcoded 256-byte lookup table.
 */
function generateSBox() {

    const sbox = new Uint8Array(256);

    for (let i = 0; i < 256; i++) {

        const inverse = gfInverse(i);

        const substituted =
            inverse ^
            rotateByte(inverse, 1) ^
            rotateByte(inverse, 2) ^
            rotateByte(inverse, 3) ^
            rotateByte(inverse, 4) ^
            0x63;

        sbox[i] = substituted & 0xFF;
    }

    return sbox;
}


const SBOX = generateSBox();


/* =========================================================
   04. BYTE AND STATE UTILITIES
========================================================= */

/**
 * Convert a hexadecimal string into a Uint8Array.
 */
function hexToBytes(hex) {

    if (typeof hex !== "string") {
        throw new TypeError("Hexadecimal input must be a string.");
    }

    const clean = hex.replace(/\s+/g, "");

    if (!/^[0-9a-fA-F]+$/.test(clean) ||
        clean.length % 2 !== 0) {

        throw new Error("Invalid hexadecimal input.");
    }

    const bytes = new Uint8Array(clean.length / 2);

    for (let i = 0; i < bytes.length; i++) {

        bytes[i] = parseInt(
            clean.slice(i * 2, i * 2 + 2),
            16
        );
    }

    return bytes;
}


/**
 * Convert bytes into uppercase hexadecimal.
 */
function bytesToHex(bytes) {

    return Array.from(bytes)
        .map(byte =>
            byte.toString(16).padStart(2, "0").toUpperCase()
        )
        .join("");
}


/**
 * Clone a state matrix.
 *
 * AES state is stored in column-major order:
 *
 * Index = column * 4 + row
 */
function cloneState(state) {

    return new Uint8Array(state);
}


/**
 * XOR two byte arrays.
 */
function xorBytes(a, b) {

    const result = new Uint8Array(a.length);

    for (let i = 0; i < a.length; i++) {
        result[i] = a[i] ^ b[i];
    }

    return result;
}


/**
 * Convert AES state into a visual 4 x 4 matrix.
 *
 * The visual rows are reconstructed from the
 * column-major internal representation.
 */
function stateToMatrix(state) {

    const matrix = [];

    for (let row = 0; row < 4; row++) {

        const currentRow = [];

        for (let col = 0; col < 4; col++) {

            currentRow.push(
                state[col * 4 + row]
            );
        }

        matrix.push(currentRow);
    }

    return matrix;
}


/* =========================================================
   05. AES KEY EXPANSION
========================================================= */

/**
 * AES-128 uses:
 *
 * 4 initial key words.
 * 44 expanded words.
 * 11 round keys.
 *
 * Every round key contains 16 bytes.
 */

const RCON = new Uint8Array([
    0x00,
    0x01,
    0x02,
    0x04,
    0x08,
    0x10,
    0x20,
    0x40,
    0x80,
    0x1B,
    0x36
]);


/**
 * Rotate a four-byte word.
 *
 * [a,b,c,d] becomes [b,c,d,a].
 */
function rotateWord(word) {

    return new Uint8Array([
        word[1],
        word[2],
        word[3],
        word[0]
    ]);
}


/**
 * Apply the AES S-box to every byte of a word.
 */
function substituteWord(word) {

    return new Uint8Array(
        Array.from(word, byte => SBOX[byte])
    );
}


/**
 * Expand a 128-bit AES key into eleven round keys.
 */
function expandKey(key) {

    if (!(key instanceof Uint8Array) ||
        key.length !== KEY_SIZE) {

        throw new Error(
            "AES-128 requires exactly 16 key bytes."
        );
    }

    const words = [];

    // Initial four words from the original key.
    for (let i = 0; i < 4; i++) {

        words.push(
            key.slice(i * 4, i * 4 + 4)
        );
    }

    // Generate remaining 40 words.
    for (let i = 4; i < 44; i++) {

        let temp = new Uint8Array(words[i - 1]);

        if (i % 4 === 0) {

            temp = rotateWord(temp);

            temp = substituteWord(temp);

            temp[0] ^= RCON[i / 4];
        }

        const newWord = new Uint8Array(4);

        for (let j = 0; j < 4; j++) {

            newWord[j] =
                words[i - 4][j] ^ temp[j];
        }

        words.push(newWord);
    }

    // Combine four words into each round key.
    const roundKeys = [];

    for (let round = 0; round <= 10; round++) {

        const roundKey = new Uint8Array(16);

        for (let word = 0; word < 4; word++) {

            roundKey.set(
                words[round * 4 + word],
                word * 4
            );
        }

        roundKeys.push(roundKey);
    }

    return roundKeys;
}


/* =========================================================
   06. SUB BYTES
========================================================= */

/**
 * Substitute every state byte using the AES S-box.
 *
 * Each byte is replaced independently.
 */
function subBytes(state) {

    const result = new Uint8Array(16);

    for (let i = 0; i < 16; i++) {

        result[i] = SBOX[state[i]];
    }

    return result;
}


/* =========================================================
   07. SHIFT ROWS
========================================================= */

/**
 * Shift the rows of the state matrix cyclically left.
 *
 * Row 0: No shift
 * Row 1: Shift left by 1
 * Row 2: Shift left by 2
 * Row 3: Shift left by 3
 */
function shiftRows(state) {

    const result = cloneState(state);

    for (let row = 0; row < 4; row++) {

        for (let col = 0; col < 4; col++) {

            const sourceCol = (col + row) % 4;

            result[col * 4 + row] =
                state[sourceCol * 4 + row];
        }
    }

    return result;
}


/* =========================================================
   08. MIX COLUMNS
========================================================= */

/**
 * Transform each state column using AES matrix
 * multiplication in GF(2^8).
 *
 * Transformation matrix:
 *
 * 02 03 01 01
 * 01 02 03 01
 * 01 01 02 03
 * 03 01 01 02
 */
function mixColumns(state) {

    const result = cloneState(state);

    for (let col = 0; col < 4; col++) {

        const offset = col * 4;

        const a0 = state[offset];
        const a1 = state[offset + 1];
        const a2 = state[offset + 2];
        const a3 = state[offset + 3];

        result[offset] =
            gfMultiply(a0, 2) ^
            gfMultiply(a1, 3) ^
            a2 ^
            a3;

        result[offset + 1] =
            a0 ^
            gfMultiply(a1, 2) ^
            gfMultiply(a2, 3) ^
            a3;

        result[offset + 2] =
            a0 ^
            a1 ^
            gfMultiply(a2, 2) ^
            gfMultiply(a3, 3);

        result[offset + 3] =
            gfMultiply(a0, 3) ^
            a1 ^
            a2 ^
            gfMultiply(a3, 2);
    }

    return result;
}


/* =========================================================
   09. ADD ROUND KEY
========================================================= */

/**
 * XOR the current state with a round key.
 */
function addRoundKey(state, roundKey) {

    return xorBytes(state, roundKey);
}


/* =========================================================
   10. ENCRYPTION STEP INFORMATION
========================================================= */

const OPERATION_DETAILS = {

    INPUT: {
        title: "Input Initialization",
        symbol: "IN",
        description:
            "The plaintext is converted into bytes and arranged " +
            "in a 4 × 4 state matrix using column-major ordering."
    },

    ADD_ROUND_KEY: {
        title: "Add Round Key",
        symbol: "XOR",
        description:
            "Every byte of the state is XORed with the " +
            "corresponding byte of the expanded round key."
    },

    SUB_BYTES: {
        title: "SubBytes Transformation",
        symbol: "S",
        description:
            "Every byte is substituted through the nonlinear " +
            "AES S-box. This provides confusion in the cipher."
    },

    SHIFT_ROWS: {
        title: "ShiftRows Transformation",
        symbol: "SHIFT",
        description:
            "Rows are cyclically shifted to the left. " +
            "The first row remains unchanged while subsequent " +
            "rows shift by one, two and three positions."
    },

    MIX_COLUMNS: {
        title: "MixColumns Transformation",
        symbol: "MIX",
        description:
            "Every column undergoes matrix multiplication " +
            "in GF(2^8). This spreads byte influence across " +
            "each column."
    },

    FINAL_OUTPUT: {
        title: "Final Ciphertext",
        symbol: "OUT",
        description:
            "The final state is converted into hexadecimal. " +
            "This 16-byte result is the AES-128 ciphertext."
    }
};


/* =========================================================
   11. AES ENCRYPTION SIMULATOR
========================================================= */

export class AESEngine {

    /**
     * Validate and convert simulation input.
     *
     * Plaintext must be exactly 16 UTF-8 bytes.
     * Key must be exactly 32 hexadecimal characters.
     */
    static validateInput(plaintext, keyHex) {

        if (typeof plaintext !== "string") {
            throw new TypeError("Plaintext must be a string.");
        }

        const plaintextBytes =
            new TextEncoder().encode(plaintext);

        if (plaintextBytes.length !== BLOCK_SIZE) {

            throw new Error(
                "Plaintext must contain exactly 16 UTF-8 bytes."
            );
        }

        if (typeof keyHex !== "string" ||
            !/^[0-9a-fA-F]{32}$/.test(keyHex)) {

            throw new Error(
                "AES-128 key must contain exactly 32 hexadecimal characters."
            );
        }

        return {
            plaintextBytes,
            keyBytes: hexToBytes(keyHex)
        };
    }


    /**
     * Generate all encryption steps.
     *
     * The returned snapshots allow the UI to move
     * forward and backward without recalculating AES.
     */
    static encrypt(plaintext, keyHex) {

        const input = this.validateInput(
            plaintext,
            keyHex
        );

        const roundKeys = expandKey(input.keyBytes);

        let state = cloneState(input.plaintextBytes);

        const steps = [];


        /**
         * Save an immutable step snapshot.
         */
        const saveStep = (
            operation,
            round,
            nextState,
            roundKey = null
        ) => {

            state = cloneState(nextState);

            const detail =
                OPERATION_DETAILS[operation];

            steps.push({

                index: steps.length,

                operation,

                round,

                title: detail.title,

                symbol: detail.symbol,

                description: detail.description,

                state: cloneState(state),

                matrix: stateToMatrix(state),

                stateHex: bytesToHex(state),

                roundKey: roundKey
                    ? cloneState(roundKey)
                    : null,

                roundKeyHex: roundKey
                    ? bytesToHex(roundKey)
                    : null

            });
        };


        // STEP 0: Original plaintext.
        saveStep(
            "INPUT",
            0,
            state
        );


        // INITIAL ROUND: Add Round Key.
        state = addRoundKey(
            state,
            roundKeys[0]
        );

        saveStep(
            "ADD_ROUND_KEY",
            0,
            state,
            roundKeys[0]
        );


        // ROUNDS 1 TO 9.
        for (let round = 1; round < NUMBER_OF_ROUNDS; round++) {

            // 1. SubBytes
            state = subBytes(state);

            saveStep(
                "SUB_BYTES",
                round,
                state
            );


            // 2. ShiftRows
            state = shiftRows(state);

            saveStep(
                "SHIFT_ROWS",
                round,
                state
            );


            // 3. MixColumns
            state = mixColumns(state);

            saveStep(
                "MIX_COLUMNS",
                round,
                state
            );


            // 4. AddRoundKey
            state = addRoundKey(
                state,
                roundKeys[round]
            );

            saveStep(
                "ADD_ROUND_KEY",
                round,
                state,
                roundKeys[round]
            );
        }


        // FINAL ROUND: Round 10.
        // MixColumns is intentionally omitted.

        state = subBytes(state);

        saveStep(
            "SUB_BYTES",
            10,
            state
        );


        state = shiftRows(state);

        saveStep(
            "SHIFT_ROWS",
            10,
            state
        );


        state = addRoundKey(
            state,
            roundKeys[10]
        );

        saveStep(
            "ADD_ROUND_KEY",
            10,
            state,
            roundKeys[10]
        );


        const ciphertext = cloneState(state);


        // Return simulation data.
        return {

            algorithm: "AES-128",

            plaintext: cloneState(input.plaintextBytes),

            plaintextHex: bytesToHex(input.plaintextBytes),

            originalKey: cloneState(input.keyBytes),

            originalKeyHex: bytesToHex(input.keyBytes),

            roundKeys,

            steps,

            ciphertext,

            ciphertextHex: bytesToHex(ciphertext),

            totalRounds: NUMBER_OF_ROUNDS,

            totalSteps: steps.length

        };
    }


    /**
     * Public transformation helpers.
     * Useful for educational inspection and testing.
     */
    static utilities = {

        gfMultiply,

        gfInverse,

        generateSBox,

        subBytes,

        shiftRows,

        mixColumns,

        addRoundKey,

        stateToMatrix,

        bytesToHex,

        hexToBytes,

        expandKey

    };

}


/* =========================================================
   12. DEFAULT EXPORT
========================================================= */

export default AESEngine;
