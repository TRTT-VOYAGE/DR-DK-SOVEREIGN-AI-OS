import json
import unittest
from urllib.error import URLError
from unittest.mock import Mock

from model_provider import (
    ModelProviderConfig, OllamaProvider, ProviderConfigurationError,
    ProviderResponseError, ProviderUnavailableError, create_model_provider, _NoRedirectHandler,
)
from model_usage_meter import ModelUsageMeter


class FakeResponse:
    def __init__(self, payload):
        self.payload = payload
    def __enter__(self):
        return self
    def __exit__(self, *args):
        return False
    def read(self, limit=-1):
        raw = json.dumps(self.payload).encode("utf-8")
        return raw[:limit] if limit >= 0 else raw


class ModelProviderTests(unittest.TestCase):
    def config(self, **kwargs):
        return ModelProviderConfig(**kwargs)

    def test_default_factory_selects_only_local_ollama(self):
        provider = create_model_provider(environ={})
        self.assertIsInstance(provider, OllamaProvider)
        self.assertEqual(provider.config.provider, "ollama")

    def test_unknown_provider_fails_closed(self):
        with self.assertRaises(ProviderConfigurationError):
            create_model_provider(environ={"DRDK_MODEL_PROVIDER": "openai"})

    def test_remote_endpoint_is_rejected(self):
        with self.assertRaises(ProviderConfigurationError):
            self.config(base_url="https://api.example.com").validate()

    def test_loopback_endpoint_with_credentials_is_rejected(self):
        with self.assertRaises(ProviderConfigurationError):
            self.config(base_url="http://user:pass@127.0.0.1:11434").validate()

    def test_loopback_endpoint_with_path_or_query_is_rejected(self):
        for url in ("http://127.0.0.1:11434/api", "http://127.0.0.1:11434?x=1"):
            with self.subTest(url=url), self.assertRaises(ProviderConfigurationError):
                self.config(base_url=url).validate()

    def test_timeout_is_bounded(self):
        for value in (0, 181):
            with self.subTest(value=value), self.assertRaises(ProviderConfigurationError):
                self.config(timeout_seconds=value).validate()

    def test_chat_uses_provider_neutral_message_contract(self):
        transport = Mock(return_value=FakeResponse({"message": {"content": "হ্যালো"}}))
        provider = OllamaProvider(self.config(), transport=transport)
        answer = provider.chat([{"role": "system", "content": "system"},
                                {"role": "user", "content": "হ্যালো"}])
        self.assertEqual(answer, "হ্যালো")
        request, timeout = transport.call_args.args
        payload = json.loads(request.data.decode("utf-8"))
        self.assertEqual(request.full_url, "http://127.0.0.1:11434/api/chat")
        self.assertEqual(payload["model"], "llama3")
        self.assertFalse(payload["stream"])
        self.assertEqual(payload["messages"][1]["content"], "হ্যালো")
        self.assertEqual(timeout, 120)

    def test_provider_usage_metadata_is_recorded_only_when_complete_and_valid(self):
        meter = ModelUsageMeter()
        payload = {"message": {"content": "hello"}, "prompt_eval_count": 12,
                   "eval_count": 8, "total_duration": 2500000}
        provider = OllamaProvider(self.config(), transport=lambda *_: FakeResponse(payload),
                                 usage_meter=meter)
        self.assertEqual(provider.chat([{"role": "user", "content": "hello"}]), "hello")
        snapshot = meter.snapshot()
        self.assertEqual(snapshot["request_count"], 1)
        self.assertEqual(snapshot["input_tokens"], 12)
        self.assertEqual(snapshot["output_tokens"], 8)
        self.assertEqual(snapshot["duration_ns"], 2500000)

    def test_missing_or_malformed_provider_usage_is_not_fabricated(self):
        meter = ModelUsageMeter()
        for payload in (
            {"message": {"content": "hello"}},
            {"message": {"content": "hello"}, "prompt_eval_count": 3},
            {"message": {"content": "hello"}, "prompt_eval_count": True, "eval_count": 2},
            {"message": {"content": "hello"}, "prompt_eval_count": -1, "eval_count": 2},
        ):
            provider = OllamaProvider(self.config(), transport=lambda *_, p=payload: FakeResponse(p),
                                      usage_meter=meter)
            self.assertEqual(provider.chat([{"role": "user", "content": "hello"}]), "hello")
        self.assertEqual(meter.snapshot()["request_count"], 0)

    def test_model_discovery_returns_names(self):
        provider = OllamaProvider(self.config(), transport=lambda *_: FakeResponse(
            {"models": [{"name": "llama3:latest"}]}))
        self.assertEqual(provider.list_models(), ["llama3:latest"])

    def test_invalid_message_contract_is_rejected_before_transport(self):
        transport = Mock()
        provider = OllamaProvider(self.config(), transport=transport)
        for messages in ([], [{"role": "tool", "content": "x"}],
                         [{"role": "user", "content": ""}], [{"role": "user", "content": 1}]):
            with self.subTest(messages=messages), self.assertRaises(ValueError):
                provider.chat(messages)
        transport.assert_not_called()

    def test_invalid_provider_payload_fails_closed(self):
        provider = OllamaProvider(self.config(), transport=lambda *_: FakeResponse({"message": {}}))
        with self.assertRaises(ProviderResponseError):
            provider.chat([{"role": "user", "content": "hello"}])

    def test_invalid_json_fails_closed(self):
        class BadResponse(FakeResponse):
            def read(self, limit=-1):
                return b"not-json"
        provider = OllamaProvider(self.config(), transport=lambda *_: BadResponse({}))
        with self.assertRaises(ProviderResponseError):
            provider.list_models()

    def test_network_failure_is_classified_as_unavailable(self):
        provider = OllamaProvider(self.config(), transport=lambda *_: (_ for _ in ()).throw(URLError("offline")))
        with self.assertRaises(ProviderUnavailableError):
            provider.list_models()

    def test_redirect_handler_refuses_redirect_targets(self):
        handler = _NoRedirectHandler()
        self.assertIsNone(handler.redirect_request(None, None, 302, "Found", {}, "https://remote.example/"))

    def test_request_size_limit_is_enforced_before_transport(self):
        transport = Mock()
        provider = OllamaProvider(self.config(), transport=transport)
        with self.assertRaises(ValueError):
            provider.chat([{"role": "user", "content": "x" * 200001}])
        transport.assert_not_called()

    def test_response_size_limit_is_enforced(self):
        class LargeResponse(FakeResponse):
            def read(self, limit=-1):
                return b"x" * (limit + 1)
        provider = OllamaProvider(self.config(), transport=lambda *_: LargeResponse({}))
        with self.assertRaises(ProviderResponseError):
            provider.list_models()


if __name__ == "__main__":
    unittest.main()
