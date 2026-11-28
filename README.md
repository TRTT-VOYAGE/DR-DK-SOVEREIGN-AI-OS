# DR-DK SOVEREIGN AI OS — Unified Local Brain Starter

Project: DR-TRTT-OPS-001  
Founder: Diamond Raja (Abu Taher)  
Chief AI Architect: Diamond King  
Brand: TRTT-VOYAGE

## What this starter provides
- React browser interface: index.html + app.jsx.
- Python standard-library local gateway: main.py.
- Diamond Brain adapter: diamond_brain.py; prefers LangChain Ollama when installed, otherwise uses Ollama's local HTTP API.
- GitHub Pages-compatible UI demonstration.
- Optional local inference through Ollama + Llama 3.

## Install-free boundary
GitHub Pages can host the static interface without installing software on your phone. It does not execute Python or host the Llama model.

Real local AI requires Ollama installed on a computer/device, the Llama 3 model downloaded, and the Python gateway running on the same machine as Ollama. VS Code is an optional editor, not a runtime dependency.

## Run locally (computer with Python 3)
1. Install Ollama from the official Ollama website and start it.
2. Run: ollama run llama3
3. In this repository folder, run: python main.py
4. Open http://127.0.0.1:8000 in that same computer's browser.

The direct Ollama HTTP fallback uses only Python's standard library. No Python packages are needed for the baseline.

## Optional LangChain adapter
To enable LangChain orchestration, run this on a computer:
python -m pip install langchain-ollama

This is optional. If the package is absent, Diamond Brain uses Ollama's HTTP API directly.

## Mobile GitHub Pages use
1. Open this repository on GitHub.
2. Go to Settings → Pages.
3. If you choose to publish the static UI, select the approved branch and root folder.
4. Open the published Pages URL on your phone.

The published page is a UI/demo only until a local gateway is available. It does not expose your local Ollama model to the public internet.

## Integrated components — not physically merged
| Component | Role | Integration boundary |
|---|---|---|
| React | UI | Browser page |
| VS Code | Editor | Development tool |
| Ollama | Local model runtime | Local HTTP API |
| LangChain | Optional orchestration | ChatOllama adapter |
| DR-DK SOVEREIGN AI OS | Control plane | Registry, contracts and governance |
| DR-DK-DIAMOND-BRAIN | Brain module candidate | Exact repository identity NOT VERIFIED |
| DR-DK-CRYSTAL | Security/crypto module candidate | Exact repository identity NOT VERIFIED |
| DR-DK-NEURAL-CORE | Neural core module candidate | Exact repository identity NOT VERIFIED |

The upstream React, VS Code, Ollama and LangChain repositories are not copied into this repository. Their codebases have different build systems, licenses and release processes. This starter integrates through interfaces and public APIs.

## Safety and limitations
- Gateway binds to 127.0.0.1 only; do not expose it directly to the public internet.
- No GitHub token, API key, password or secret is required.
- No remote repository write, cross-repository dispatch, publishing, Telegram send or production deployment is implemented.
- No external repository is enrolled by this starter.
- Local Ollama responses are not available from GitHub Pages alone.
- The three named TRTT module repositories were not found under the supplied TRTT-VOYAGE owner during initial metadata lookup; exact paths remain NOT VERIFIED.
- React/Babel CDN scripts require internet access when the UI loads.

## Files
- main.py — local web server and Ollama API proxy.
- diamond_brain.py — local model adapter, LangChain optional.
- index.html — no-build browser entry point.
- app.jsx — React UI.
- README.md — setup and safety guide.

## Verification
This PR is a source scaffold. CI, browser runtime, Android physical testing and actual Ollama inference must pass before runtime is described as verified. GitHub Pages deployment and model inference are not performed by adding these files.
