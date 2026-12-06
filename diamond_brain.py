"""Diamond Brain prompt validation and provider-neutral model dispatch."""
from __future__ import annotations

from native_core import validate_message
from model_provider import ProviderUnavailableError, create_model_provider
from prompt_policy import require_allowed_prompt
from runtime_fallback import RuntimeFallbackController


class OllamaUnavailableError(RuntimeError):
    """Raised when the configured local Ollama service and fallbacks are unavailable."""


SYSTEM_PROMPT = (
    "You are Diamond Brain, the local assistant for DR-DK SOVEREIGN AI OS. "
    "Answer clearly. Use Bengali when the user writes Bengali. Do not claim "
    "access to files, repositories, tools, or the internet unless provided. "
    "Never reveal secrets."
)


def ask_brain(message, model="llama3", ollama_url="http://127.0.0.1:11434",
              fallback_models=()):
    text = (message or "").strip()
    validate_message(text)
    require_allowed_prompt(text)
    primary_provider = create_model_provider(base_url=ollama_url, model=model)
    controller = RuntimeFallbackController(
        primary_provider,
        primary_model=model,
        fallback_models=fallback_models,
        provider_factory=lambda fallback_model: create_model_provider(
            base_url=ollama_url, model=fallback_model
        ),
    )
    try:
        return controller.chat([
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": text},
        ])
    except ProviderUnavailableError as exc:
        raise OllamaUnavailableError(
            "Configured local Ollama model attempts are unavailable. Verify the service and installed models."
        ) from exc


if __name__ == "__main__":
    print("Diamond Brain local console. Type exit to stop.")
    while True:
        try:
            prompt = input("আপনি: ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nবন্ধ করা হলো."); break
        if prompt.lower() in {"exit", "quit"}: break
        try: print("Diamond Brain:", ask_brain(prompt))
        except Exception as error: print("সমস্যা:", error)
