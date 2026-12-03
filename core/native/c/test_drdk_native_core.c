#include "drdk_native_core.h"
#ifdef NDEBUG
#undef NDEBUG
#endif
#include <assert.h>
#include <stddef.h>
#include <stdint.h>

int main(void) {
    static const uint8_t ascii[] = {'D', 'R', '-', 'D', 'K'};
    static const uint8_t bengali[] = {0xE0u, 0xA6u, 0xB9u, 0xE0u, 0xA6u, 0xBF};
    static const uint8_t embedded_nul[] = {'A', 0u, 'B'};
    static const uint8_t invalid_continuation[] = {0xE0u, 0x20u, 0x80u};
    static const uint8_t overlong[] = {0xC0u, 0xAFu};
    static const uint8_t surrogate[] = {0xEDu, 0xA0u, 0x80u};
    static const uint8_t above_unicode_max[] = {0xF4u, 0x90u, 0x80u, 0x80u};

    assert(drdk_native_core_abi_version() == DRDK_NATIVE_CORE_ABI_VERSION);
    assert(drdk_validate_utf8(ascii, sizeof(ascii), 32u) == DRDK_STATUS_OK);
    assert(drdk_validate_utf8(bengali, sizeof(bengali), 32u) == DRDK_STATUS_OK);
    assert(drdk_validate_utf8(ascii, sizeof(ascii), 4u) == DRDK_STATUS_INPUT_TOO_LARGE);
    assert(drdk_validate_utf8(ascii, 0u, 32u) == DRDK_STATUS_EMPTY_INPUT);
    assert(drdk_validate_utf8(NULL, 3u, 32u) == DRDK_STATUS_INVALID_ARGUMENT);
    assert(drdk_validate_utf8(embedded_nul, sizeof(embedded_nul), 32u) == DRDK_STATUS_EMBEDDED_NUL);
    assert(drdk_validate_utf8(invalid_continuation, sizeof(invalid_continuation), 32u) == DRDK_STATUS_INVALID_UTF8);
    assert(drdk_validate_utf8(overlong, sizeof(overlong), 32u) == DRDK_STATUS_INVALID_UTF8);
    assert(drdk_validate_utf8(surrogate, sizeof(surrogate), 32u) == DRDK_STATUS_INVALID_UTF8);
    assert(drdk_validate_utf8(above_unicode_max, sizeof(above_unicode_max), 32u) == DRDK_STATUS_INVALID_UTF8);
    assert(drdk_validate_utf8(ascii, sizeof(ascii), 0u) == DRDK_STATUS_INVALID_ARGUMENT);
    return 0;
}
