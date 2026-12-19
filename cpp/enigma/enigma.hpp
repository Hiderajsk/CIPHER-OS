
#ifndef CIPHER_ENIGMA_HPP
#define CIPHER_ENIGMA_HPP

#include <string>
#include <vector>
#include <array>

namespace Cipher {

    class EnigmaMachine {

    public:

        EnigmaMachine();

        // Configure the three rotors, left to right.
        void setRotors(
            const std::string& left,
            const std::string& middle,
            const std::string& right
        );

        // Configure the reflector.
        void setReflector(const std::string& reflector);

        // Configure ring settings (1-26).
        void setRingSettings(
            int left,
            int middle,
            int right
        );

        // Configure initial rotor positions (A-Z).
        void setPositions(
            char left,
            char middle,
            char right
        );

        // Configure plugboard pairs, e.g. "AB CD EF".
        void setPlugboard(const std::string& pairs);

        // Encrypt or decrypt a message.
        std::string process(const std::string& input);

        // Process one character and return its output.
        char processCharacter(char input);

        // Reset rotor positions.
        void reset();

        // Get current rotor positions.
        std::string getPositions() const;

    private:

        struct Rotor {

            std::string name;
            std::string wiring;
            char notch;

            int position;
            int ring;

            std::array<int, 26> forward;
            std::array<int, 26> backward;

            Rotor(
                const std::string& name,
                const std::string& wiring,
                char notch
            );

            void initialize();

            int encodeForward(int input) const;

            int encodeBackward(int input) const;

            bool atNotch() const;

            void step();

            int offset() const;
        };


        Rotor leftRotor;
        Rotor middleRotor;
        Rotor rightRotor;

        std::string reflectorName;

        std::array<int, 26> reflector;

        std::array<int, 26> plugboard;

        // Original positions used by reset().
        int initialLeft;
        int initialMiddle;
        int initialRight;

        void configureReflector(
            const std::string& name
        );

        void stepRotors();

        int passThroughPlugboard(int input) const;

        static int charToIndex(char character);

        static char indexToChar(int index);

        static std::string normalize(const std::string& input);

    };

}

#endif
