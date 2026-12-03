#include "drdk_native_core.h"

uint32_t drdk_native_core_abi_version(void) {
    return DRDK_NATIVE_CORE_ABI_VERSION;
}

static int is_continuation(uint8_t value) {
    return value >= 0x80u && value <= 0xBFu;
}

static int valid_utf8(const uint8_t *input, size_t length) {
    size_t i = 0u;
    while (i < length) {
        const uint8_t first = input[i];
        if (first == 0u) return 0;
        if (first <= 0x7Fu) { i += 1u; continue; }
        if (first >= 0xC2u && first <= 0xDFu) {
            if (i + 1u >= length || !is_continuation(input[i + 1u])) return 0;
            i += 2u; continue;
        }
        if (first == 0xE0u) {
            if (i + 2u >= length || input[i + 1u] < 0xA0u || input[i + 1u] > 0xBFu || !is_continuation(input[i + 2u])) return 0;
            i += 3u; continue;
        }
        if ((first >= 0xE1u && first <= 0xECu) || (first >= 0xEEu && first <= 0xEFu)) {
            if (i + 2u >= length || !is_continuation(input[i + 1u]) || !is_continuation(input[i + 2u])) return 0;
            i += 3u; continue;
        }
        if (first == 0xEDu) {
            if (i + 2u >= length || input[i + 1u] < 0x80u || input[i + 1u] > 0x9Fu || !is_continuation(input[i + 2u])) return 0;
            i += 3u; continue;
        }
        if (first == 0xF0u) {
            if (i + 3u >= length || input[i + 1u] < 0x90u || input[i + 1u] > 0xBFu || !is_continuation(input[i + 2u]) || !is_continuation(input[i + 3u])) return 0;
            i += 4u; continue;
        }
        if (first >= 0xF1u && first <= 0xF3u) {
            if (i + 3u >= length || !is_continuation(input[i + 1u]) || !is_continuation(input[i + 2u]) || !is_continuation(input[i + 3u])) return 0;
            i += 4u; continue;
        }
        if (first == 0xF4u) {
            if (i + 3u >= length || input[i + 1u] < 0x80u || input[i + 1u] > 0x8Fu || !is_continuation(input[i + 2u]) || !is_continuation(input[i + 3u])) return 0;
            i += 4u; continue;
        }
        return 0;
    }
    return 1;
}

drdk_status drdk_validate_utf8(const uint8_t *input, size_t length, size_t max_bytes) {
    size_t i;
    if (max_bytes == 0u || (input == NULL && length > 0u)) return DRDK_STATUS_INVALID_ARGUMENT;
    if (length == 0u) return DRDK_STATUS_EMPTY_INPUT;
    if (length > max_bytes) return DRDK_STATUS_INPUT_TOO_LARGE;
    if (input == NULL) return DRDK_STATUS_INVALID_ARGUMENT;
    if (!valid_utf8(input, length)) {
        for (i = 0u; i < length; ++i) if (input[i] == 0u) return DRDK_STATUS_EMBEDDED_NUL;
        return DRDK_STATUS_INVALID_UTF8;
    }
    return DRDK_STATUS_OK;
}

const char *drdk_status_message(drdk_status status) {
    switch (status) {
        case DRDK_STATUS_OK: return "ok";
        case DRDK_STATUS_INVALID_ARGUMENT: return "invalid argument";
        case DRDK_STATUS_EMPTY_INPUT: return "empty input";
        case DRDK_STATUS_INPUT_TOO_LARGE: return "input too large";
        case DRDK_STATUS_INVALID_UTF8: return "invalid UTF-8";
        case DRDK_STATUS_EMBEDDED_NUL: return "embedded NUL byte";
        default: return "unknown status";
    }
}
