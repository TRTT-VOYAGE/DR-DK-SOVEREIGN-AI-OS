import unittest
from unittest.mock import Mock, patch

from diamond_brain import SYSTEM_PROMPT, ask_brain
from model_provider import ProviderUnavailableError
from runtime_fallback import RuntimeFallbackExhaustedError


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
    def test_explicit_fallback_model_is_created_only_after_primary_unavailable(self, factory):
        primary = Mock()
        primary.chat.side_effect = ProviderUnavailableError("offline")
        fallback = Mock()
        fallback.chat.return_value = "backup answer"
        factory.side_effect = [primary, fallback]
        self.assertEqual(ask_brain("hello", fallback_models=("mistral",)), "backup answer")
        self.assertEqual(factory.call_args_list, [
            unittest.mock.call(base_url="http://127.0.0.1:11434", model="llama3"),
            unittest.mock.call(base_url="http://127.0.0.1:11434", model="mistral"),
        ])

    @patch("diamond_brain.create_model_provider")
    def test_no_fallback_is_attempted_by_default(self, factory):
        primary = Mock()
        primary.chat.side_effect = ProviderUnavailableError("offline")
        factory.return_value = primary
        with self.assertRaises(Exception) as caught:
            ask_brain("hello")
        from diamond_brain import OllamaUnavailableError
        self.assertIsInstance(caught.exception, OllamaUnavailableError)
        factory.assert_called_once_with(base_url="http://127.0.0.1:11434", model="llama3")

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

    @patch("diamond_brain.create_model_provider")
    def test_unavailable_primary_and_fallback_are_sanitized(self, factory):
        primary = Mock()
        primary.chat.side_effect = ProviderUnavailableError("offline")
        backup = Mock()
        backup.chat.side_effect = ProviderUnavailableError("offline")
        factory.side_effect = [primary, backup]
        from diamond_brain import OllamaUnavailableError
        with self.assertRaises(OllamaUnavailableError):
            ask_brain("hello", fallback_models=("mistral",))


if __name__ == "__main__":
    unittest.main()
