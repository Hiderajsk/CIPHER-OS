
#ifndef CIPHER_BINARY_UTILS_HPP
#define CIPHER_BINARY_UTILS_HPP

#include <cstdint>
#include <string>
#include <vector>
#include <stdexcept>

namespace Cipher {

    using Byte = std::uint8_t;
    using ByteArray = std::vector<Byte>;

    // Convert a string into a byte array.
    ByteArray stringToBytes(const std::string& input);

    // Convert a byte array into a string.
    std::string bytesToString(const ByteArray& input);

    // Convert bytes into a hexadecimal string.
    std::string bytesToHex(const ByteArray& input);

    // Convert hexadecimal text into bytes.
    ByteArray hexToBytes(const std::string& hex);

    // Convert one byte into an 8-bit binary string.
    std::string byteToBinary(Byte value);

    // Convert binary text into a byte.
    Byte binaryToByte(const std::string& binary);

    // Append a 32-bit unsigned integer in big-endian order.
    void appendUint32(ByteArray& output, std::uint32_t value);

    // Read a 32-bit unsigned integer in big-endian order.
    std::uint32_t readUint32(
        const ByteArray& input,
        std::size_t offset
    );

    // Validate whether a string contains only hexadecimal characters.
    bool isValidHex(const std::string& input);

    // Validate whether a string contains only binary characters.
    bool isValidBinary(const std::string& input);

    // Calculate the total number of bits in a byte array.
    std::size_t bitLength(const ByteArray& input);

}

#endif
