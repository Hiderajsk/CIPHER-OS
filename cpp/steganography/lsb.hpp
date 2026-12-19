
#ifndef CIPHER_LSB_HPP
#define CIPHER_LSB_HPP

#include <cstdint>
#include <string>
#include <vector>

namespace Cipher {

    class LSBSteganography {

    public:

        using Byte = std::uint8_t;

        using ByteArray = std::vector<Byte>;

        // Header format:
        // 4 bytes magic identifier: CSTG
        // 4 bytes payload length (big-endian)
        static constexpr std::size_t HEADER_SIZE = 8;

        static constexpr std::size_t CHANNELS_PER_PIXEL = 4;

        // Encode a message into RGBA image pixels.
        static ByteArray encode(
            const ByteArray& rgba,
            int width,
            int height,
            const std::string& message
        );

        // Decode a message from RGBA image pixels.
        static std::string decode(
            const ByteArray& rgba,
            int width,
            int height
        );

        // Calculate maximum message capacity in bytes.
        static std::size_t calculateCapacity(
            int width,
            int height
        );

        // Calculate how many RGB channel bits are available.
        static std::size_t calculateAvailableBits(
            int width,
            int height
        );

        // Check whether a message can fit inside an image.
        static bool canEncode(
            int width,
            int height,
            std::size_t messageSize
        );

    private:

        static void validateImage(
            const ByteArray& rgba,
            int width,
            int height
        );

        static ByteArray createPayload(
            const std::string& message
        );

        static Byte extractBit(
            Byte value
        );

        static Byte replaceLSB(
            Byte original,
            Byte bit
        );

    };

}

#endif
