
#include "enigma.hpp"

#include <stdexcept>
#include <cctype>
#include <algorithm>

namespace Cipher {

    namespace {

        constexpr int ALPHABET_SIZE = 26;

        const std::string ALPHABET =
            "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

        // Historical Enigma rotor configurations.
        struct RotorConfig {
            const char* wiring;
            char notch;
        };

        RotorConfig getRotorConfig(const std::string& name) {

            if (name == "I")
                return {"EKMFLGDQVZNTOWYHXUSPAIBRCJ", 'Q'};

            if (name == "II")
                return {"AJDKSIRUXBLHWTMCQGZNPYFVOE", 'E'};

            if (name == "III")
                return {"BDFHJLCPRTXVZNYEIWGAKMUSQO", 'V'};

            if (name == "IV")
                return {"ESOVPZJAYQUIRHXLNFTGKDCMWB", 'J'};

            if (name == "V")
                return {"VZBRGITYUPSDNHLXAWMJQOFECK", 'Z'};

            throw std::invalid_argument(
                "Unsupported rotor: " + name
            );
        }

    }


    // =====================================================
    // ROTOR IMPLEMENTATION
    // =====================================================

    EnigmaMachine::Rotor::Rotor(
        const std::string& rotorName,
        const std::string& rotorWiring,
        char rotorNotch
    )
        : name(rotorName),
          wiring(rotorWiring),
          notch(rotorNotch),
          position(0),
          ring(1)
    {

        initialize();
    }


    void EnigmaMachine::Rotor::initialize() {

        if (wiring.size() != 26) {

            throw std::invalid_argument(
                "Rotor wiring must contain 26 characters."
            );
        }

        std::array<bool, 26> seen{};

        for (int i = 0; i < 26; ++i) {

            int output = wiring[i] - 'A';

            if (output < 0 || output >= 26 || seen[output]) {

                throw std::invalid_argument(
                    "Invalid rotor wiring."
                );
            }

            seen[output] = true;

            forward[i] = output;

            backward[output] = i;
        }
    }


    int EnigmaMachine::Rotor::offset() const {

        return position - (ring - 1);
    }


    int EnigmaMachine::Rotor::encodeForward(int input) const {

        int shifted = (input + offset() + 26) % 26;

        int wired = forward[shifted];

        return (wired - offset() + 26) % 26;
    }


    int EnigmaMachine::Rotor::encodeBackward(int input) const {

        int shifted = (input + offset() + 26) % 26;

        int wired = backward[shifted];

        return (wired - offset() + 26) % 26;
    }


    bool EnigmaMachine::Rotor::atNotch() const {

        int notchIndex = notch - 'A';

        int visibleNotch =
            (notchIndex - (ring - 1) + 26) % 26;

        return position == visibleNotch;
    }


    void EnigmaMachine::Rotor::step() {

        position = (position + 1) % 26;
    }


    // =====================================================
    // MACHINE CONSTRUCTOR
    // =====================================================

    EnigmaMachine::EnigmaMachine()
        : leftRotor(
            "I",
            getRotorConfig("I").wiring,
            getRotorConfig("I").notch
        ),
          middleRotor(
            "II",
            getRotorConfig("II").wiring,
            getRotorConfig("II").notch
        ),
          rightRotor(
            "III",
            getRotorConfig("III").wiring,
            getRotorConfig("III").notch
        ),
          reflectorName("B"),
          initialLeft(0),
          initialMiddle(0),
          initialRight(0)
    {

        for (int i = 0; i < 26; ++i) {
            plugboard[i] = i;
        }

        configureReflector("B");
    }


    // =====================================================
    // ROTOR CONFIGURATION
    // =====================================================

    void EnigmaMachine::setRotors(
        const std::string& left,
        const std::string& middle,
        const std::string& right
    ) {

        if (left == middle ||
            middle == right ||
            left == right) {

            throw std::invalid_argument(
                "All three rotors must be different."
            );
        }

        auto l = getRotorConfig(left);
        auto m = getRotorConfig(middle);
        auto r = getRotorConfig(right);

        leftRotor = Rotor(left, l.wiring, l.notch);

        middleRotor = Rotor(middle, m.wiring, m.notch);

        rightRotor = Rotor(right, r.wiring, r.notch);

        setPositions('A', 'A', 'A');

        setRingSettings(1, 1, 1);
    }


    // =====================================================
    // REFLECTOR CONFIGURATION
    // =====================================================

    void EnigmaMachine::configureReflector(
        const std::string& name
    ) {

        std::string wiring;

        if (name == "B") {

            wiring = "YRUHQSLDPXNGOKMIEBFZCWVJAT";

        } else if (name == "C") {

            wiring = "FVPJIAOYEDRZXWGCTKUQSBNMHL";

        } else {

            throw std::invalid_argument(
                "Unsupported reflector."
            );
        }

        reflectorName = name;

        for (int i = 0; i < 26; ++i) {

            reflector[i] = wiring[i] - 'A';
        }
    }


    void EnigmaMachine::setReflector(
        const std::string& name
    ) {

        configureReflector(name);
    }


    // =====================================================
    // RING SETTINGS
    // =====================================================

    void EnigmaMachine::setRingSettings(
        int left,
        int middle,
        int right
    ) {

        if (left < 1 || left > 26 ||
            middle < 1 || middle > 26 ||
            right < 1 || right > 26) {

            throw std::invalid_argument(
                "Ring settings must be between 1 and 26."
            );
        }

        leftRotor.ring = left;
        middleRotor.ring = middle;
        rightRotor.ring = right;
    }


    // =====================================================
    // INITIAL ROTOR POSITIONS
    // =====================================================

    void EnigmaMachine::setPositions(
        char left,
        char middle,
        char right
    ) {

        left = std::toupper(
            static_cast<unsigned char>(left)
        );

        middle = std::toupper(
            static_cast<unsigned char>(middle)
        );

        right = std::toupper(
            static_cast<unsigned char>(right)
        );

        initialLeft = charToIndex(left);
        initialMiddle = charToIndex(middle);
        initialRight = charToIndex(right);

        leftRotor.position = initialLeft;
        middleRotor.position = initialMiddle;
        rightRotor.position = initialRight;
    }


    // =====================================================
    // PLUGBOARD
    // =====================================================

    void EnigmaMachine::setPlugboard(
        const std::string& pairs
    ) {

        for (int i = 0; i < 26; ++i) {
            plugboard[i] = i;
        }

        std::array<bool, 26> used{};

        std::string normalized = pairs;

        for (char& character : normalized) {

            character = std::toupper(
                static_cast<unsigned char>(character)
            );
        }

        std::string pair;

        for (std::size_t i = 0; i <= normalized.size(); ++i) {

            char character =
                i < normalized.size() ? normalized[i] : ' ';

            if (std::isspace(
                    static_cast<unsigned char>(character)
                )) {

                if (pair.empty()) {
                    continue;
                }

                if (pair.size() != 2) {

                    throw std::invalid_argument(
                        "Each plugboard pair must contain two letters."
                    );
                }

                int a = charToIndex(pair[0]);
                int b = charToIndex(pair[1]);

                if (a == b || used[a] || used[b]) {

                    throw std::invalid_argument(
                        "Plugboard letters cannot be reused."
                    );
                }

                plugboard[a] = b;
                plugboard[b] = a;

                used[a] = true;
                used[b] = true;

                pair.clear();

            } else {

                if (character < 'A' || character > 'Z') {

                    throw std::invalid_argument(
                        "Invalid plugboard character."
                    );
                }

                pair.push_back(character);
            }
        }
    }


    // =====================================================
    // ROTOR STEPPING
    // =====================================================

    void EnigmaMachine::stepRotors() {

        // Check notch positions BEFORE stepping.
        bool middleAtNotch = middleRotor.atNotch();

        bool rightAtNotch = rightRotor.atNotch();

        // Double-stepping mechanism.
        if (middleAtNotch) {

            leftRotor.step();
        }

        if (middleAtNotch || rightAtNotch) {

            middleRotor.step();
        }

        // Right rotor always steps.
        rightRotor.step();
    }


    // =====================================================
    // PLUGBOARD TRANSFORMATION
    // =====================================================

    int EnigmaMachine::passThroughPlugboard(
        int input
    ) const {

        return plugboard[input];
    }


    // =====================================================
    // CHARACTER CONVERSION
    // =====================================================

    int EnigmaMachine::charToIndex(char character) {

        character = std::toupper(
            static_cast<unsigned char>(character)
        );

        if (character < 'A' || character > 'Z') {

            throw std::invalid_argument(
                "Expected an alphabetic character."
            );
        }

        return character - 'A';
    }


    char EnigmaMachine::indexToChar(int index) {

        return static_cast<char>('A' + index);
    }


    std::string EnigmaMachine::normalize(
        const std::string& input
    ) {

        std::string result = input;

        for (char& character : result) {

            character = std::toupper(
                static_cast<unsigned char>(character)
            );
        }

        return result;
    }


    // =====================================================
    // ENIGMA CHARACTER PROCESSING
    // =====================================================

    char EnigmaMachine::processCharacter(char input) {

        if (!std::isalpha(
                static_cast<unsigned char>(input)
            )) {

            return input;
        }

        bool lowercase = std::islower(
            static_cast<unsigned char>(input)
        );

        // Enigma steps before processing each letter.
        stepRotors();

        int value = charToIndex(input);

        // 1. Plugboard.
        value = passThroughPlugboard(value);

        // 2. Right rotor.
        value = rightRotor.encodeForward(value);

        // 3. Middle rotor.
        value = middleRotor.encodeForward(value);

        // 4. Left rotor.
        value = leftRotor.encodeForward(value);

        // 5. Reflector.
        value = reflector[value];

        // 6. Return through left rotor.
        value = leftRotor.encodeBackward(value);

        // 7. Return through middle rotor.
        value = middleRotor.encodeBackward(value);

        // 8. Return through right rotor.
        value = rightRotor.encodeBackward(value);

        // 9. Final plugboard.
        value = passThroughPlugboard(value);

        char output = indexToChar(value);

        return lowercase
            ? static_cast<char>(std::tolower(output))
            : output;
    }


    // =====================================================
    // COMPLETE MESSAGE PROCESSING
    // =====================================================

    std::string EnigmaMachine::process(
        const std::string& input
    ) {

        std::string output;

        output.reserve(input.size());

        for (char character : input) {

            output.push_back(
                processCharacter(character)
            );
        }

        return output;
    }


    // =====================================================
    // RESET MACHINE
    // =====================================================

    void EnigmaMachine::reset() {

        leftRotor.position = initialLeft;

        middleRotor.position = initialMiddle;

        rightRotor.position = initialRight;
    }


    // =====================================================
    // GET CURRENT ROTOR POSITIONS
    // =====================================================

    std::string EnigmaMachine::getPositions() const {

        std::string result;

        result.push_back(
            indexToChar(leftRotor.position)
        );

        result.push_back(
            indexToChar(middleRotor.position)
        );

        result.push_back(
            indexToChar(rightRotor.position)
        );

        return result;
    }

}
