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
- A dedicated test-only JNI harness is provided under `core/native/android/jni-harness/`; it builds the same C source and exercises the versioned ABI through Java native methods.
- The harness is not wired into the production Brain Android app. No production app package, lifecycle, or process boundary has been identified.
- The GitHub Actions emulator job runs instrumentation tests on an API 35 x86_64 virtual device; a physical Android device test remains NOT TESTED.
- Do not load the native library into a production Android app by default. Keep it opt-in until production integration, crash-containment review, and owner approval pass.
