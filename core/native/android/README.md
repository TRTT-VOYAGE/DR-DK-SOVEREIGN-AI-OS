# DR-DK Native Core — Android NDK Build

This directory documents the Android NDK cross-build of the shared C11 core.

## Build

Install Android NDK 27.2.12479018 and CMake, then run from the repository root:

```sh
cmake -S core/native/c -B build-android \
  -DCMAKE_TOOLCHAIN_FILE="$ANDROID_NDK_HOME/build/cmake/android.toolchain.cmake" \
  -DANDROID_ABI=arm64-v8a \
  -DANDROID_PLATFORM=android-24 \
  -DBUILD_TESTING=OFF
cmake --build build-android --config Release
```

The output is an Android-native shared library for arm64-v8a. The same C source and ABI are used; no forked implementation is maintained.

## Integration boundary

- This validates NDK compilation only; it does not create an APK or Android application.
- JNI bindings are not added until the actual Android app package name, Java/Kotlin bridge class, lifecycle, and process boundary are identified.
- Do not load the native library into an Android app by default. Keep it opt-in until device tests, crash-containment review, and owner approval pass.
- Android emulator/device execution and JNI integration remain NOT TESTED.
