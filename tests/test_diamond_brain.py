import unittest
from unittest.mock import Mock, patch

from diamond_brain import SYSTEM_PROMPT, ask_brain
from model_provider import ProviderUnavailableError
from model_usage_meter import ModelUsageMeter


class DiamondBrainTests(unittest.TestCase):
    @patch("diamond_brain.create_model_provider")
    def test_dispatches_validated_messages_through_provider_contract(self, factory):
        provider = Mock()
        provider.chat.return_value = "হ্যালো"
        factory.return_value = provider
        self.assertEqual(ask_brain("হ্যালো"), "হ্যালো")
        factory.assert_called_once_with(base_url="http://127.0.0.1:11434", model="llama3")
        messages = provider.chat.call_args.args[0]
        self.assertEqual(messages[0], {"role": "system", "content": SYSTEM_PROMPT})
        self.assertEqual(messages[1], {"role": "user", "content": "হ্যালো"})

    @patch("diamond_brain.create_model_provider")
    def test_optional_usage_meter_is_passed_only_when_supplied(self, factory):
        meter = ModelUsageMeter()
        factory.return_value.chat.return_value = "ok"
        self.assertEqual(ask_brain("hello", usage_meter=meter), "ok")
        factory.assert_called_once_with(base_url="http://127.0.0.1:11434",
                                        model="llama3", usage_meter=meter)

    def test_empty_prompt_is_rejected_before_provider_creation(self):
        with patch("diamond_brain.create_model_provider") as factory:
            with self.assertRaises(ValueError):
                ask_brain("   ")
            factory.assert_not_called()

    def test_oversized_prompt_is_rejected_before_provider_creation(self):
        with patch("diamond_brain.create_model_provider") as factory:
            with self.assertRaises(ValueError):
                ask_brain("x" * 8001)
            factory.assert_not_called()

    def test_embedded_nul_is_rejected_before_provider_creation(self):
        with patch("diamond_brain.create_model_provider") as factory:
            with self.assertRaisesRegex(ValueError, "NUL"):
                ask_brain("hello\x00world")
            factory.assert_not_called()

    def test_unavailable_provider_is_sanitized_to_ollama_error(self):
        with patch("diamond_brain.create_model_provider") as factory:
            factory.return_value.chat.side_effect = ProviderUnavailableError("private host")
            from diamond_brain import OllamaUnavailableError
            with self.assertRaises(OllamaUnavailableError):
                ask_brain("hello")


if __name__ == "__main__":
    unittest.main()
