
#include "lsb.hpp"

#include "../common/binary_utils.hpp"

#include <stdexcept>
#include <limits>

namespace Cipher {

    namespace {

        constexpr std::size_t RGB_CHANNELS = 3;

        constexpr char MAGIC[4] = {
            'C', 'S', 'T', 'G'
        };

    }


    // =====================================================
    // IMAGE VALIDATION
    // =====================================================

    void LSBSteganography::validateImage(
        const ByteArray& rgba,
        int width,
        int height
    ) {

        if (width <= 0 || height <= 0) {

            throw std::invalid_argument(
                "Image dimensions must be positive."
            );
        }

        const std::size_t w =
            static_cast<std::size_t>(width);

        const std::size_t h =
            static_cast<std::size_t>(height);

        if (w > std::numeric_limits<std::size_t>::max() / h) {

            throw std::invalid_argument(
                "Image dimensions are too large."
            );
        }

        const std::size_t pixels = w * h;

        if (pixels >
            std::numeric_limits<std::size_t>::max() /
            CHANNELS_PER_PIXEL) {

            throw std::invalid_argument(
                "Image buffer size overflow."
            );
        }

        const std::size_t expectedSize =
            pixels * CHANNELS_PER_PIXEL;

        if (rgba.size() != expectedSize) {

            throw std::invalid_argument(
                "RGBA buffer size does not match image dimensions."
            );
        }
    }


    // =====================================================
    // LSB OPERATIONS
    // =====================================================

    LSBSteganography::Byte
    LSBSteganography::extractBit(Byte value) {

        return value & 1;
    }


    LSBSteganography::Byte
    LSBSteganography::replaceLSB(
        Byte original,
        Byte bit
    ) {

        return (original & 0xFE) | (bit & 1);
    }


    // =====================================================
    // CAPACITY CALCULATION
    // =====================================================

    std::size_t LSBSteganography::calculateAvailableBits(
        int width,
        int height
    ) {

        if (width <= 0 || height <= 0) {
            throw std::invalid_argument(
                "Invalid image dimensions."
            );
        }

        const std::size_t w =
            static_cast<std::size_t>(width);

        const std::size_t h =
            static_cast<std::size_t>(height);

        if (w > std::numeric_limits<std::size_t>::max() / h) {

            throw std::invalid_argument(
                "Image dimensions are too large."
            );
        }

        const std::size_t pixels = w * h;

        if (pixels >
            std::numeric_limits<std::size_t>::max() /
            RGB_CHANNELS / 8) {

            throw std::invalid_argument(
                "Image capacity overflow."
            );
        }

        // One available bit per RGB channel.
        // Alpha channel is not used.
        return pixels * RGB_CHANNELS;
    }


    std::size_t LSBSteganography::calculateCapacity(
        int width,
        int height
    ) {

        const std::size_t availableBits =
            calculateAvailableBits(width, height);

        // Eight bits are needed for one payload byte.
        const std::size_t totalBytes =
            availableBits / 8;

        // Reserve space for the 8-byte header.
        if (totalBytes <= HEADER_SIZE) {
            return 0;
        }

        return totalBytes - HEADER_SIZE;
    }


    bool LSBSteganography::canEncode(
        int width,
        int height,
        std::size_t messageSize
    ) {

        return messageSize <= calculateCapacity(
            width,
            height
        );
    }


    // =====================================================
    // PAYLOAD CREATION
    // =====================================================

    LSBSteganography::ByteArray
    LSBSteganography::createPayload(
        const std::string& message
    ) {

        ByteArray payload;

        payload.reserve(
            HEADER_SIZE + message.size()
        );

        // Add the magic identifier.
        for (char character : MAGIC) {

            payload.push_back(
                static_cast<Byte>(character)
            );
        }

        // Add message length.
        Cipher::appendUint32(
            payload,
            static_cast<std::uint32_t>(message.size())
        );

        // Add message bytes.
        ByteArray messageBytes =
            Cipher::stringToBytes(message);

        payload.insert(
            payload.end(),
            messageBytes.begin(),
            messageBytes.end()
        );

        return payload;
    }


    // =====================================================
    // LSB ENCODING
    // =====================================================

    LSBSteganography::ByteArray
    LSBSteganography::encode(
        const ByteArray& rgba,
        int width,
        int height,
        const std::string& message
    ) {

        validateImage(rgba, width, height);

        if (message.size() >
            std::numeric_limits<std::uint32_t>::max()) {

            throw std::invalid_argument(
                "Message is too large."
            );
        }

        if (!canEncode(
                width,
                height,
                message.size()
            )) {

            throw std::runtime_error(
                "Message exceeds image capacity."
            );
        }

        // Create payload containing header and message.
        ByteArray payload = createPayload(message);

        // Work on a copy to preserve the original buffer.
        ByteArray output = rgba;

        std::size_t bitIndex = 0;

        // Process every byte of the payload.
        for (Byte payloadByte : payload) {

            // Process bits from most significant to least significant.
            for (int bit = 7; bit >= 0; --bit) {

                Byte currentBit =
                    (payloadByte >> bit) & 1;

                // Skip alpha channel.
                std::size_t pixelChannel =
                    (bitIndex / 3) * 4 +
                    (bitIndex % 3);

                output[pixelChannel] =
                    replaceLSB(
                        output[pixelChannel],
                        currentBit
                    );

                ++bitIndex;
            }
        }

        return output;
    }


    // =====================================================
    // LSB DECODING
    // =====================================================

    std::string LSBSteganography::decode(
        const ByteArray& rgba,
        int width,
        int height
    ) {

        validateImage(rgba, width, height);

        const std::size_t availableBits =
            calculateAvailableBits(width, height);

        const std::size_t availableBytes =
            availableBits / 8;

        if (availableBytes < HEADER_SIZE) {

            throw std::runtime_error(
                "Image is too small to contain a payload."
            );
        }

        std::size_t bitIndex = 0;

        auto readByte = [&]() -> Byte {

            Byte result = 0;

            for (int bit = 0; bit < 8; ++bit) {

                std::size_t pixelChannel =
                    (bitIndex / 3) * 4 +
                    (bitIndex % 3);

                Byte extracted =
                    extractBit(rgba[pixelChannel]);

                result = (result << 1) | extracted;

                ++bitIndex;
            }

            return result;
        };


        // -------------------------------------------------
        // Read and validate magic identifier.
        // -------------------------------------------------

        for (int i = 0; i < 4; ++i) {

            if (readByte() != static_cast<Byte>(MAGIC[i])) {

                throw std::runtime_error(
                    "No valid CIPHER OS payload found."
                );
            }
        }


        // -------------------------------------------------
        // Read payload length.
        // -------------------------------------------------

        std::uint32_t messageLength = 0;

        for (int i = 0; i < 4; ++i) {

            messageLength =
                (messageLength << 8) | readByte();
        }


        // -------------------------------------------------
        // Validate payload length.
        // -------------------------------------------------

        const std::size_t remainingBytes =
            availableBytes - HEADER_SIZE;

        if (messageLength > remainingBytes) {

            throw std::runtime_error(
                "Invalid or corrupted payload length."
            );
        }


        // -------------------------------------------------
        // Extract message.
        // -------------------------------------------------

        ByteArray messageBytes;

        messageBytes.reserve(messageLength);

        for (std::uint32_t i = 0; i < messageLength; ++i) {

            messageBytes.push_back(readByte());
        }

        return Cipher::bytesToString(messageBytes);
    }

}
