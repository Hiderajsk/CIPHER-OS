
#include "binary_utils.hpp"

#include <sstream>
#include <iomanip>
#include <algorithm>

namespace Cipher {

    ByteArray stringToBytes(const std::string& input) {

        ByteArray result;

        result.reserve(input.size());

        for (unsigned char character : input) {
            result.push_back(static_cast<Byte>(character));
        }

        return result;
    }


    std::string bytesToString(const ByteArray& input) {

        std::string result;

        result.reserve(input.size());

        for (Byte value : input) {
            result.push_back(static_cast<char>(value));
        }

        return result;
    }


    std::string bytesToHex(const ByteArray& input) {

        std::ostringstream output;

        output << std::uppercase << std::hex
               << std::setfill('0');

        for (Byte value : input) {

            output << std::setw(2)
                   << static_cast<int>(value);
        }

        return output.str();
    }


    ByteArray hexToBytes(const std::string& hex) {

        if (hex.size() % 2 != 0) {
            throw std::invalid_argument(
                "Hexadecimal input must have an even length."
            );
        }

        if (!isValidHex(hex)) {
            throw std::invalid_argument(
                "Invalid hexadecimal input."
            );
        }

        ByteArray result;

        result.reserve(hex.size() / 2);

        for (std::size_t i = 0; i < hex.size(); i += 2) {

            unsigned int value = 0;

            std::stringstream stream;

            stream << std::hex << hex.substr(i, 2);

            stream >> value;

            result.push_back(static_cast<Byte>(value));
        }

        return result;
    }


    std::string byteToBinary(Byte value) {

        std::string result(8, '0');

        for (int i = 7; i >= 0; --i) {

            result[i] = (value & 1) ? '1' : '0';

            value >>= 1;
        }

        return result;
    }


    Byte binaryToByte(const std::string& binary) {

        if (binary.size() != 8 || !isValidBinary(binary)) {

            throw std::invalid_argument(
                "Binary input must contain exactly 8 bits."
            );
        }

        Byte result = 0;

        for (char bit : binary) {

            result <<= 1;

            if (bit == '1') {
                result |= 1;
            }
        }

        return result;
    }


    void appendUint32(
        ByteArray& output,
        std::uint32_t value
    ) {

        output.push_back((value >> 24) & 0xFF);

        output.push_back((value >> 16) & 0xFF);

        output.push_back((value >> 8) & 0xFF);

        output.push_back(value & 0xFF);
    }


    std::uint32_t readUint32(
        const ByteArray& input,
        std::size_t offset
    ) {

        if (offset + 4 > input.size()) {

            throw std::out_of_range(
                "Cannot read uint32: insufficient bytes."
            );
        }

        return
            (static_cast<std::uint32_t>(input[offset]) << 24) |
            (static_cast<std::uint32_t>(input[offset + 1]) << 16) |
            (static_cast<std::uint32_t>(input[offset + 2]) << 8) |
            static_cast<std::uint32_t>(input[offset + 3]);
    }


    bool isValidHex(const std::string& input) {

        return std::all_of(
            input.begin(),
            input.end(),
            [](unsigned char character) {

                return
                    (character >= '0' && character <= '9') ||
                    (character >= 'A' && character <= 'F') ||
                    (character >= 'a' && character <= 'f');
            }
        );
    }


    bool isValidBinary(const std::string& input) {

        return std::all_of(
            input.begin(),
            input.end(),
            [](char character) {

                return character == '0' || character == '1';
            }
        );
    }


    std::size_t bitLength(const ByteArray& input) {

        return input.size() * 8;
    }

}
