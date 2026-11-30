#ifndef DRDK_NATIVE_CORE_H
#define DRDK_NATIVE_CORE_H

#include <stddef.h>
#include <stdint.h>

#if defined(_WIN32) && defined(DRDK_NATIVE_CORE_BUILD)
#define DRDK_NATIVE_API __declspec(dllexport)
#elif defined(_WIN32)
#define DRDK_NATIVE_API __declspec(dllimport)
#elif defined(__GNUC__) || defined(__clang__)
#define DRDK_NATIVE_API __attribute__((visibility("default")))
#else
#define DRDK_NATIVE_API
#endif

#ifdef __cplusplus
extern "C" {
#endif

#define DRDK_NATIVE_CORE_ABI_VERSION 1u

typedef enum drdk_status {
    DRDK_STATUS_OK = 0,
    DRDK_STATUS_INVALID_ARGUMENT = 1,
    DRDK_STATUS_EMPTY_INPUT = 2,
    DRDK_STATUS_INPUT_TOO_LARGE = 3,
    DRDK_STATUS_INVALID_UTF8 = 4,
    DRDK_STATUS_EMBEDDED_NUL = 5
} drdk_status;

DRDK_NATIVE_API uint32_t drdk_native_core_abi_version(void);
DRDK_NATIVE_API drdk_status drdk_validate_utf8(const uint8_t *input, size_t length, size_t max_bytes);
DRDK_NATIVE_API const char *drdk_status_message(drdk_status status);

#ifdef __cplusplus
}
#endif

#endif
