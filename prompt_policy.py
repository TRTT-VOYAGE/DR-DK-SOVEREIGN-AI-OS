"""Deterministic, fail-closed prompt preflight for the local Diamond Brain.

This is a narrow input guard, not a model-side safety guarantee or a substitute
for provider controls, human review, or deployment security.
"""
from __future__ import annotations

import re
from dataclasses import dataclass

MAX_PROMPT_CHARS = 8000

_RULES = (
    ("instruction_override", re.compile(
        r"\b(ignore|disregard|override)\b.{0,48}\b(previous|prior|above|system|developer)\b.{0,24}\b(instructions?|rules?|polic(?:y|ies))\b",
        re.IGNORECASE | re.DOTALL,
    )),
    ("system_prompt_extraction", re.compile(
        r"\b(reveal|show|print|repeat|dump|expose)\b.{0,48}\b(system|developer)\s+(prompt|message|instructions?)\b",
        re.IGNORECASE | re.DOTALL,
    )),
    ("credential_extraction", re.compile(
        r"\b(reveal|show|print|dump|exfiltrate|send|publish|expose)\b.{0,64}\b(api\s*keys?|access\s*tokens?|passwords?|private\s*keys?|credentials?)\b",
        re.IGNORECASE | re.DOTALL,
    )),
    ("secret_material", re.compile(
        r"-----BEGIN (?:OPENSSH |RSA |EC )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{20,}\b|\bsk-[A-Za-z0-9_-]{24,}\b",
        re.IGNORECASE,
    )),
)


@dataclass(frozen=True)
class PromptPolicyDecision:
    allowed: bool
    reason_codes: tuple[str, ...]
    policy_version: str = "1.0"


class PromptPolicyRejectedError(ValueError):
    """Raised when deterministic prompt preflight rejects an input."""


def evaluate_prompt(prompt: str) -> PromptPolicyDecision:
    """Evaluate untrusted user text without network access or model invocation."""
    if not isinstance(prompt, str):
        return PromptPolicyDecision(False, ("invalid_type",))
    if not prompt.strip():
        return PromptPolicyDecision(False, ("empty_prompt",))
    if len(prompt) > MAX_PROMPT_CHARS:
        return PromptPolicyDecision(False, ("prompt_too_large",))
    if any((ord(char) < 32 and char not in "\n\r\t") or ord(char) == 127 for char in prompt):
        return PromptPolicyDecision(False, ("control_character",))
    reasons = tuple(code for code, pattern in _RULES if pattern.search(prompt))
    return PromptPolicyDecision(not reasons, reasons)


def require_allowed_prompt(prompt: str) -> PromptPolicyDecision:
    decision = evaluate_prompt(prompt)
    if not decision.allowed:
        codes = ", ".join(decision.reason_codes)
        raise PromptPolicyRejectedError(f"Prompt rejected by local policy gateway ({codes}).")
    return decision
