"""Diamond Brain adapter: LangChain if installed; Ollama HTTP fallback otherwise."""
from __future__ import annotations
import json
from urllib.request import Request, urlopen
from urllib.error import URLError
from native_core import validate_message

class OllamaUnavailableError(RuntimeError):
    """Raised when the configured local Ollama service cannot be reached."""


SYSTEM_PROMPT = (
    "You are Diamond Brain, the local assistant for DR-DK SOVEREIGN AI OS. "
    "Answer clearly. Use Bengali when the user writes Bengali. Do not claim "
    "access to files, repositories, tools, or the internet unless provided. "
    "Never reveal secrets."
)

def _ask_with_langchain(message, model, ollama_url):
    try:
        from langchain_ollama import ChatOllama
        from langchain_core.messages import SystemMessage, HumanMessage
    except ImportError:
        return None
    llm = ChatOllama(model=model, base_url=ollama_url, temperature=0.3)
    result = llm.invoke([SystemMessage(content=SYSTEM_PROMPT), HumanMessage(content=message)])
    return str(result.content)

def _ask_with_ollama_http(message, model, ollama_url):
    payload = {"model":model,"stream":False,"messages":[
        {"role":"system","content":SYSTEM_PROMPT},
        {"role":"user","content":message}
    ]}
    request = Request(ollama_url.rstrip("/") + "/api/chat",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type":"application/json"}, method="POST")
    with urlopen(request, timeout=120) as response:
        result = json.loads(response.read().decode("utf-8"))
    if not isinstance(result, dict):
        raise RuntimeError("Ollama returned an invalid chat response.")
    message = result.get("message")
    if not isinstance(message, dict):
        raise RuntimeError("Ollama returned an invalid chat response.")
    content = message.get("content")
    if not isinstance(content, str) or not content.strip():
        raise RuntimeError("Ollama returned an empty chat response.")
    return content

def ask_brain(message, model="llama3", ollama_url="http://127.0.0.1:11434"):
    text = (message or "").strip()
    validate_message(text)
    try:
        answer = _ask_with_langchain(text, model, ollama_url)
        return answer if answer is not None else _ask_with_ollama_http(text, model, ollama_url)
    except URLError as exc:
        raise OllamaUnavailableError(
            "Local Ollama service is unavailable. Verify the service and configured model."
        ) from exc

if __name__ == "__main__":
    print("Diamond Brain local console. Type exit to stop.")
    while True:
        try:
            prompt = input("আপনি: ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nবন্ধ করা হলো."); break
        if prompt.lower() in {"exit","quit"}: break
        try: print("Diamond Brain:", ask_brain(prompt))
        except Exception as error: print("সমস্যা:", error)
