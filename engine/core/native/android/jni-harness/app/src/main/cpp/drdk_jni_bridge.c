#include <jni.h>
#include <stdint.h>
#include "drdk_native_core.h"

JNIEXPORT jint JNICALL
Java_com_trttvoyage_drdk_nativecore_NativeCoreBridge_nativeAbiVersion(
    JNIEnv *env, jclass type) {
    (void)env;
    (void)type;
    return (jint)drdk_native_core_abi_version();
}

JNIEXPORT jint JNICALL
Java_com_trttvoyage_drdk_nativecore_NativeCoreBridge_nativeValidate(
    JNIEnv *env, jclass type, jstring message) {
    const char *utf;
    jsize length;
    drdk_status status;
    (void)type;

    if (message == NULL) return (jint)DRDK_STATUS_INVALID_ARGUMENT;
    utf = (*env)->GetStringUTFChars(env, message, NULL);
    if (utf == NULL) return (jint)DRDK_STATUS_INVALID_ARGUMENT;

    length = (*env)->GetStringUTFLength(env, message);
    status = drdk_validate_utf8((const uint8_t *)utf, (size_t)length, 32000u);
    (*env)->ReleaseStringUTFChars(env, message, utf);
    return (jint)status;
}
