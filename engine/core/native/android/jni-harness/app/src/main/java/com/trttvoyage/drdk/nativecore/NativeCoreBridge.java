package com.trttvoyage.drdk.nativecore;

/** Minimal JNI boundary used only by the isolated Android test harness. */
public final class NativeCoreBridge {
    static {
        System.loadLibrary("drdk_android_jni");
    }

    private NativeCoreBridge() {}

    public static native int nativeAbiVersion();
    public static native int nativeValidate(String message);
}
