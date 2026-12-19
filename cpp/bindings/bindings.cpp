
#include <emscripten.h>
#include <emscripten/bind.h>
#include <emscripten/val.h>

#include <cstdint>
#include <string>
#include <vector>

#include "../enigma/enigma.hpp"
#include "../steganography/lsb.hpp"

using namespace emscripten;

namespace {

    // =====================================================
    // JAVASCRIPT UINT8ARRAY -> C++ BYTE ARRAY
    // =====================================================

    std::vector<std::uint8_t> jsArrayToBytes(
        const val& input
    ) {

        const unsigned int length =
            input["length"].as<unsigned int>();

        std::vector<std::uint8_t> output(length);

        for (unsigned int i = 0; i < length; ++i) {

            output[i] = input[i].as<std::uint8_t>();
        }

        return output;
    }


    // =====================================================
    // C++ BYTE ARRAY -> JAVASCRIPT UINT8ARRAY
    // =====================================================

    val bytesToJsArray(
        const std::vector<std::uint8_t>& input
    ) {

        val result = val::global("Uint8Array").new_(
            input.size()
        );

        for (std::size_t i = 0; i < input.size(); ++i) {

            result.set(
                i,
                static_cast<unsigned int>(input[i])
            );
        }

        return result;
    }


    // =====================================================
    // ENIGMA CONVENIENCE FUNCTION
    // =====================================================

    std::string enigmaTransform(
        const std::string& message,

        const std::string& rotorLeft,
        const std::string& rotorMiddle,
        const std::string& rotorRight,

        const std::string& reflector,

        int ringLeft,
        int ringMiddle,
        int ringRight,

        const std::string& positions,

        const std::string& plugboard
    ) {

        if (positions.size() != 3) {

            throw std::invalid_argument(
                "Rotor positions must contain exactly 3 letters."
            );
        }

        Cipher::EnigmaMachine machine;

        machine.setRotors(
            rotorLeft,
            rotorMiddle,
            rotorRight
        );

        machine.setReflector(reflector);

        machine.setRingSettings(
            ringLeft,
            ringMiddle,
            ringRight
        );

        machine.setPositions(
            positions[0],
            positions[1],
            positions[2]
        );

        machine.setPlugboard(plugboard);

        return machine.process(message);
    }


    // =====================================================
    // STEGANOGRAPHY ENCODING
    // =====================================================

    val steganographyEncode(
        const val& rgba,
        int width,
        int height,
        const std::string& message
    ) {

        auto pixels = jsArrayToBytes(rgba);

        auto encoded =
            Cipher::LSBSteganography::encode(
                pixels,
                width,
                height,
                message
            );

        return bytesToJsArray(encoded);
    }


    // =====================================================
    // STEGANOGRAPHY DECODING
    // =====================================================

    std::string steganographyDecode(
        const val& rgba,
        int width,
        int height
    ) {

        auto pixels = jsArrayToBytes(rgba);

        return Cipher::LSBSteganography::decode(
            pixels,
            width,
            height
        );
    }


    // =====================================================
    // IMAGE CAPACITY
    // =====================================================

    std::size_t steganographyCapacity(
        int width,
        int height
    ) {

        return Cipher::LSBSteganography::calculateCapacity(
            width,
            height
        );
    }


    // =====================================================
    // CAPACITY VALIDATION
    // =====================================================

    bool steganographyCanEncode(
        int width,
        int height,
        std::size_t messageSize
    ) {

        return Cipher::LSBSteganography::canEncode(
            width,
            height,
            messageSize
        );
    }

}


// =========================================================
// EMSCRIPTEN EXPORTS
// =========================================================

EMSCRIPTEN_BINDINGS(cipher_os_module) {

    // -----------------------------------------------------
    // ENIGMA CLASS
    // -----------------------------------------------------

    class_<Cipher::EnigmaMachine>("EnigmaMachine")

        .constructor<>()

        .function(
            "setRotors",
            &Cipher::EnigmaMachine::setRotors
        )

        .function(
            "setReflector",
            &Cipher::EnigmaMachine::setReflector
        )

        .function(
            "setRingSettings",
            &Cipher::EnigmaMachine::setRingSettings
        )

        .function(
            "setPositions",
            &Cipher::EnigmaMachine::setPositions
        )

        .function(
            "setPlugboard",
            &Cipher::EnigmaMachine::setPlugboard
        )

        .function(
            "process",
            &Cipher::EnigmaMachine::process
        )

        .function(
            "processCharacter",
            &Cipher::EnigmaMachine::processCharacter
        )

        .function(
            "getPositions",
            &Cipher::EnigmaMachine::getPositions
        )

        .function(
            "reset",
            &Cipher::EnigmaMachine::reset
        );


    // -----------------------------------------------------
    // ENIGMA CONVENIENCE FUNCTION
    // -----------------------------------------------------

    function(
        "enigmaTransform",
        &enigmaTransform
    );


    // -----------------------------------------------------
    // STEGANOGRAPHY
    // -----------------------------------------------------

    function(
        "steganographyEncode",
        &steganographyEncode
    );

    function(
        "steganographyDecode",
        &steganographyDecode
    );

    function(
        "steganographyCapacity",
        &steganographyCapacity
    );

    function(
        "steganographyCanEncode",
        &steganographyCanEncode
    );

}
