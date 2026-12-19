
cmake_minimum_required(VERSION 3.16)

project(CIPHER_OS_CPP LANGUAGES CXX)

# =========================================================
# C++ STANDARD
# =========================================================

set(CMAKE_CXX_STANDARD 17)

set(CMAKE_CXX_STANDARD_REQUIRED ON)

set(CMAKE_CXX_EXTENSIONS OFF)


# =========================================================
# SOURCE FILES
# =========================================================

set(COMMON_SOURCES

    common/binary_utils.cpp

)

set(ENIGMA_SOURCES

    enigma/enigma.cpp

)

set(STEGANOGRAPHY_SOURCES

    steganography/lsb.cpp

)

set(BINDING_SOURCE

    bindings/bindings.cpp

)


# =========================================================
# OUTPUT DIRECTORIES
# =========================================================

set(WASM_ROOT

    ${CMAKE_CURRENT_SOURCE_DIR}/../wasm

)

file(MAKE_DIRECTORY ${WASM_ROOT}/enigma)

file(MAKE_DIRECTORY ${WASM_ROOT}/steganography)


# =========================================================
# SHARED INCLUDE DIRECTORIES
# =========================================================

include_directories(

    ${CMAKE_CURRENT_SOURCE_DIR}

)


# =========================================================
# ENIGMA WEBASSEMBLY TARGET
# =========================================================

add_executable(

    enigma_wasm

    ${BINDING_SOURCE}

    ${COMMON_SOURCES}

    ${ENIGMA_SOURCES}

    ${STEGANOGRAPHY_SOURCES}

)

set_target_properties(

    enigma_wasm

    PROPERTIES

    OUTPUT_NAME "enigma"

    SUFFIX ".js"

    RUNTIME_OUTPUT_DIRECTORY
    "${WASM_ROOT}/enigma"

)

target_link_options(

    enigma_wasm

    PRIVATE

    --bind

    -sMODULARIZE=1

    -sEXPORT_NAME=EnigmaModule

    -sALLOW_MEMORY_GROWTH=1

    -sENVIRONMENT=web

    -sFILESYSTEM=0

    -sDISABLE_EXCEPTION_CATCHING=0

)


# =========================================================
# STEGANOGRAPHY WEBASSEMBLY TARGET
# =========================================================

add_executable(

    steganography_wasm

    ${BINDING_SOURCE}

    ${COMMON_SOURCES}

    ${ENIGMA_SOURCES}

    ${STEGANOGRAPHY_SOURCES}

)

set_target_properties(

    steganography_wasm

    PROPERTIES

    OUTPUT_NAME "steganography"

    SUFFIX ".js"

    RUNTIME_OUTPUT_DIRECTORY
    "${WASM_ROOT}/steganography"

)

target_link_options(

    steganography_wasm

    PRIVATE

    --bind

    -sMODULARIZE=1

    -sEXPORT_NAME=SteganographyModule

    -sALLOW_MEMORY_GROWTH=1

    -sENVIRONMENT=web

    -sFILESYSTEM=0

    -sDISABLE_EXCEPTION_CATCHING=0

)
