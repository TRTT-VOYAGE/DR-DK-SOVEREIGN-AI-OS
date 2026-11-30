# DR-DK Core Engine

- Python = Brain orchestration and Ollama adapter.
- Rust = existing engine scaffold (`core/src/lib.rs`).
- C = isolated native input-boundary module (`core/native/c/`).

The C module exposes a small versioned C ABI and performs bounded UTF-8 validation without dynamic allocation. The Python Brain adapter loads it only when an explicitly configured or local build library is available; otherwise it uses the standard-library Python safety fallback.

Build and test the C module:

```sh
cmake -S core/native/c -B core/native/c/build -DBUILD_TESTING=ON
cmake --build core/native/c/build --config Release
ctest --test-dir core/native/c/build --output-on-failure
```

To activate the compiled shared library in the Python Brain, set `DRDK_C_CORE_LIBRARY` to its exact path before starting `main.py`. The native library is optional and is not built into GitHub Pages or enabled on Android by this change.
