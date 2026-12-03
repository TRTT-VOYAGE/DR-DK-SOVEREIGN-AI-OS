"""Read-only syntax validator for DCL-GRAMMAR-001 v0.1.

This module reads DCL text and validates its declared structure. It never
executes build/deploy commands, generates code, or creates application files.
"""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import re


ERROR_UNKNOWN_KEYWORD = "DCL-E001"
ERROR_POLICY_REQUIRED = "DCL-E002"
ERROR_DEPLOY_BLOCKED = "DCL-E003"

_KEYWORDS = {
    "diamond", "app", "build", "deploy", "policy", "gate",
    "from", "to", "version", "owner", "domain", "name", "type",
    "region", "use-policy", "allow", "deny", "require-approval",
    "check", "on-fail", "true", "false",
}
_IDENTIFIER = re.compile(r"[a-z][a-z0-9_-]*\\Z")


@dataclass(frozen=True)
class ParseResult:
    status: str
    error_code: str | None = None

    @property
    def passed(self) -> bool:
        return self.status == "PASS"


@dataclass(frozen=True)
class _Token:
    value: str
    kind: str
    line: int


def _fail(code: str) -> ParseResult:
    return ParseResult("FAIL", code)


def _tokenize(source: str) -> tuple[list[_Token] | None, ParseResult | None]:
    """Tokenize keywords, identifiers, strings, braces and line boundaries."""
    tokens: list[_Token] = []
    for line_number, raw_line in enumerate(source.splitlines(), start=1):
        line = raw_line.split("#", 1)[0]
        i = 0
        while i < len(line):
            char = line[i]
            if char.isspace():
                i += 1
                continue
            if char in "{}":
                tokens.append(_Token(char, "brace", line_number))
                i += 1
                continue
            if char == '"':
                end = i + 1
                escaped = False
                while end < len(line):
                    current = line[end]
                    if current == '"' and not escaped:
                        break
                    if current == "\\\\" and not escaped:
                        escaped = True
                    else:
                        escaped = False
                    end += 1
                if end >= len(line):
                    return None, _fail(ERROR_UNKNOWN_KEYWORD)
                tokens.append(_Token(line[i + 1:end], "string", line_number))
                i = end + 1
                continue

            end = i
            while end < len(line) and not line[end].isspace() and line[end] not in '{}"':
                end += 1
            value = line[i:end]
            if not value:
                return None, _fail(ERROR_UNKNOWN_KEYWORD)
            if value in _KEYWORDS:
                tokens.append(_Token(value, "keyword", line_number))
            elif _IDENTIFIER.fullmatch(value):
                tokens.append(_Token(value, "identifier", line_number))
            else:
                return None, _fail(ERROR_UNKNOWN_KEYWORD)
            i = end
        tokens.append(_Token("\\n", "newline", line_number))
    return tokens, None


class _Parser:
    def __init__(self, tokens: list[_Token]) -> None:
        self.tokens = tokens
        self.position = 0
        self.policies: set[str] = set()
        self.gates: set[str] = set()
        self.phase = 0
        self.saw_diamond = False

    def current(self) -> _Token | None:
        return self.tokens[self.position] if self.position < len(self.tokens) else None

    def take(self) -> _Token | None:
        token = self.current()
        if token is not None:
            self.position += 1
        return token

    def skip_newlines(self) -> None:
        while self.current() is not None and self.current().kind == "newline":
            self.take()

    def expect(self, value: str | None = None, kind: str | None = None) -> _Token:
        token = self.take()
        if token is None or (value is not None and token.value != value) or (kind is not None and token.kind != kind):
            raise ValueError
        return token

    def line_end(self) -> None:
        token = self.current()
        if token is not None and token.kind != "newline" and token.value != "}":
            raise ValueError
        if token is not None and token.kind == "newline":
            self.take()

    def body(self, allowed: dict[str, str]) -> list[tuple[str, str]]:
        self.expect("{")
        entries: list[tuple[str, str]] = []
        while True:
            self.skip_newlines()
            token = self.current()
            if token is None:
                raise ValueError
            if token.value == "}":
                self.take()
                return entries
            key = self.expect(kind="keyword").value
            expected_kind = allowed.get(key)
            if expected_kind is None:
                raise ValueError
            if expected_kind == "boolean":
                value = self.expect(kind="keyword").value
                if value not in {"true", "false"}:
                    raise ValueError
            else:
                value = self.expect(kind=expected_kind).value
            self.line_end()
            entries.append((key, value))

    def parse(self) -> ParseResult:
        try:
            self.skip_newlines()
            while self.current() is not None:
                token = self.expect(kind="keyword")
                if token.value == "diamond":
                    if self.phase != 0 or self.saw_diamond:
                        raise ValueError
                    name = self.expect(kind="identifier").value
                    self.body({"version": "string", "owner": "string", "domain": "string"})
                    self.saw_diamond = True
                    self.phase = 1
                elif token.value == "policy":
                    if not self.saw_diamond or self.phase > 1:
                        raise ValueError
                    name = self.expect(kind="identifier").value
                    self.body({"allow": "string", "deny": "string", "require-approval": "identifier"})
                    self.policies.add(name)
                    self.phase = 1
                elif token.value == "gate":
                    if not self.saw_diamond or self.phase > 1:
                        raise ValueError
                    name = self.expect(kind="identifier").value
                    self.body({"check": "string", "on-fail": "string"})
                    self.gates.add(name)
                    self.phase = 1
                elif token.value == "app":
                    if not self.saw_diamond or self.phase > 2:
                        raise ValueError
                    name = self.expect(kind="identifier").value
                    entries = self.body({
                        "name": "string", "type": "string", "region": "string",
                        "use-policy": "identifier",
                    })
                    refs = [value for key, value in entries if key == "use-policy"]
                    if not refs or any(ref not in self.policies for ref in refs):
                        return _fail(ERROR_POLICY_REQUIRED)
                    self.phase = 2
                elif token.value == "build":
                    if not self.saw_diamond or self.phase > 3:
                        raise ValueError
                    self.expect(kind="identifier")
                    self.expect("from")
                    self.expect(kind="identifier")
                    self.line_end()
                    self.phase = 3
                elif token.value == "deploy":
                    if not self.saw_diamond or self.phase > 3:
                        raise ValueError
                    self.expect(kind="identifier")
                    self.expect("to")
                    self.expect(kind="identifier")
                    self.line_end()
                    # Static guard only: a deploy declaration requires a gate
                    # declaration in the document. Actual gate execution/results
                    # are intentionally outside this read-only parser's scope.
                    if not self.gates:
                        return _fail(ERROR_DEPLOY_BLOCKED)
                    self.phase = 3
                else:
                    return _fail(ERROR_UNKNOWN_KEYWORD)
                self.skip_newlines()
            if not self.saw_diamond:
                raise ValueError
            return ParseResult("PASS")
        except ValueError:
            return _fail(ERROR_UNKNOWN_KEYWORD)


def parse_file(path: str | Path) -> ParseResult:
    """Read and validate one .dcl file; do not execute any declared command."""
    source_path = Path(path)
    if source_path.suffix != ".dcl":
        return _fail(ERROR_UNKNOWN_KEYWORD)
    try:
        source = source_path.read_text(encoding="utf-8")
    except (OSError, UnicodeError):
        return _fail(ERROR_UNKNOWN_KEYWORD)

    tokens, error = _tokenize(source)
    if error is not None:
        return error
    assert tokens is not None
    return _Parser(tokens).parse()
