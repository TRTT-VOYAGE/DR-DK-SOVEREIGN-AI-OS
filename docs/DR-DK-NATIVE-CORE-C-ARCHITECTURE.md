# DR-DK Brain — C Native Core Layer Architecture

**Status:** Proposed architecture for owner review  
**Project:** DR-TRTT-OPS-001  
**System:** DR-DK SOVEREIGN AI OS

## 1. Decision

C is part of the DR-DK Brain technology plan as a **bounded native-performance layer**. It is not the whole AI Brain and is not the default place for orchestration, model prompting, UI, networking, or business logic.

Use C only when profiling identifies a measurable performance or hardware-integration need that cannot be handled adequately in the higher-level application layer.

## 2. Intended architecture

User Interface / Client  
↓  
Application Orchestrator (Python or another suitable high-level layer)  
↓  
Model Runtime Adapter  
↓  
Ollama local API when installed/configured  
↓  
Local model selected according to hardware capability

Separate path: Isolated Native C Library → narrow C ABI → validation and bounded resources.

The native C library is a separate component with a narrow interface. It does not own model selection, credentials, application authorization, or general network access.

## 3. Technology roles

| Technology | Intended role | Boundary |
|---|---|---|
| C | Small native utilities and performance-critical operations | Isolated library; explicit memory ownership |
| Python / high-level app | Orchestration, workflows, prompt construction, integration | Main application logic |
| Ollama | Local model runtime and model lifecycle | Documented local API when installed/configured |
| llama.cpp | Optional local inference backend | Separate C/C++ project; not the same as the C utility layer |

Ollama is a runtime, not a model. Model choice and local execution depend on available RAM, storage, CPU/GPU support, and device capability. Local inference avoids per-call hosted API charges but still uses device resources and electricity.

## 4. Native interface rules

- Use a narrow, versioned C ABI.
- Prefer opaque handles instead of exposing internal structs across the ABI.
- Document ownership for every allocated object and buffer.
- Provide explicit create/use/destroy functions and deterministic cleanup.
- Validate null pointers, lengths, encodings, ranges, and all return codes.
- Define maximum input sizes and bounded allocation policies.
- Avoid global mutable state.
- Make cancellation and timeout behavior explicit for long-running work.
- Never pass secrets into native code or log sensitive input.
- Do not expose arbitrary filesystem or process execution capabilities.

## 5. Mobile and crash containment

A pointer or memory error in C can crash the host process. Therefore:

- Do not load experimental C code into the main Android process by default.
- Prefer a separate process/service boundary for components that may crash or process untrusted input.
- Enforce CPU, memory, input-size, and execution-time limits.
- Test on representative Android hardware and OS versions before enabling mobile use.
- A desktop build is not evidence of mobile stability.

## 6. Required engineering checks

Before any release candidate:

1. Compile with strict warnings and treat warnings as errors.
2. Run deterministic unit tests for normal and error paths.
3. Fuzz parsers and all untrusted input boundaries.
4. Run AddressSanitizer and UndefinedBehaviorSanitizer where supported.
5. Check ABI compatibility and resource cleanup.
6. Benchmark against the high-level implementation on target hardware.
7. Record memory use, CPU use, latency, and crash behavior.
8. Keep the native module disabled by default until checks pass and the owner approves rollout.

## 7. Repository and upstream boundaries

- This architecture document belongs to the first-party DR-DK OS repository.
- The existing TRTT-VOYAGE/ollama repository is treated as an upstream-derived fork and is not modified by this task.
- Do not change upstream Ollama or other third-party repositories.
- Learn from external interfaces and ideas, then implement independent code under compatible licensing.
- Any future change to a fork or upstream must be separately scoped and approved.

## 8. Implementation sequence

1. Identify the actual Brain runtime repository and its build system.
2. Profile a real workload and choose one small C component.
3. Add a standalone C library and tests on a feature branch.
4. Define and test the ABI boundary.
5. Integrate behind a feature flag or process boundary.
6. Run desktop and target-device tests.
7. Benchmark and document measured benefits.
8. Submit a separate PR for owner review before enabling it.

## 9. Current verification status

- Architecture and safety requirements: documented in this proposal.
- Native C source/library: **IMPLEMENTED** at `core/native/c/` (C11 ABI v1; bounded UTF-8 input validation; no dynamic allocation).
- Python Brain integration: **IMPLEMENTED** through optional `ctypes` loading; Python safety fallback remains available.
- Local compiler/CMake build and C unit tests: **PASS** in the development validation run.
- AddressSanitizer/UndefinedBehaviorSanitizer C test run: **PASS** in the development validation run.
- Python integration tests with the compiled C library: **PASS** (11 tests total across the Brain and native-core suites).
- Android NDK build and device test: **NOT TESTED**.
- Ollama installation/model availability: **NOT TESTED**.
- Runtime integration and benchmark: **NOT TESTED**.

The C validation module is implemented and wired into the local Python Brain adapter when a compatible shared library is built and configured. This is a real native input-validation component, not a C-based language model or inference engine. The model runtime remains Ollama.

## 10. Cross-platform build status

- Linux desktop CMake build and CTest: covered by the native platform CI matrix.
- Windows desktop CMake build and CTest: covered by the native platform CI matrix.
- Android NDK arm64-v8a cross-compilation: covered by the native platform CI matrix using NDK 27.2.12479018 and Android API 24.
- The same portable C11 source and versioned ABI are reused; platform-specific duplicate implementations are not maintained.
- Android JNI/application integration, APK packaging, emulator/device execution, and mobile crash isolation remain NOT TESTED until the actual Android app bridge and package are identified.
- macOS build, 32-bit Android ABIs, and performance benchmarks remain NOT TESTED.
