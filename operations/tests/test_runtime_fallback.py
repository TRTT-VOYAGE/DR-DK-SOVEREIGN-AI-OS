import unittest
from unittest.mock import Mock

from model_provider import ProviderResponseError, ProviderUnavailableError
from runtime_fallback import (
    RuntimeFallbackConfigurationError,
    RuntimeFallbackController,
    RuntimeFallbackExhaustedError,
)


class RuntimeFallbackControllerTests(unittest.TestCase):
    def controller(self, primary, models=(), factory=None):
        return RuntimeFallbackController(
            primary,
            primary_model="primary",
            fallback_models=models,
            provider_factory=factory or (lambda model: Mock()),
        )

    def test_primary_success_does_not_construct_or_call_fallback(self):
        primary = Mock()
        primary.chat.return_value = "primary answer"
        factory = Mock()
        controller = self.controller(primary, ("backup-a",), factory)
        self.assertEqual(controller.chat([{"role": "user", "content": "hello"}]), "primary answer")
        factory.assert_not_called()

    def test_unavailable_primary_uses_only_explicit_local_fallback_order(self):
        primary = Mock()
        primary.chat.side_effect = ProviderUnavailableError("offline")
        backup = Mock()
        backup.chat.return_value = "backup answer"
        factory = Mock(return_value=backup)
        controller = self.controller(primary, ("backup-a", "backup-b"), factory)
        messages = [{"role": "user", "content": "hello"}]
        self.assertEqual(controller.chat(messages), "backup answer")
        factory.assert_called_once_with("backup-a")
        backup.chat.assert_called_once_with(messages)

    def test_all_unavailable_raises_safe_exhaustion_error(self):
        primary = Mock()
        primary.chat.side_effect = ProviderUnavailableError("offline")
        backup = Mock()
        backup.chat.side_effect = ProviderUnavailableError("offline")
        controller = self.controller(primary, ("backup-a",), lambda _: backup)
        with self.assertRaises(RuntimeFallbackExhaustedError) as caught:
            controller.chat([{"role": "user", "content": "hello"}])
        self.assertEqual(caught.exception.attempted_models, ("primary", "backup-a"))

    def test_invalid_provider_response_does_not_trigger_fallback(self):
        primary = Mock()
        primary.chat.side_effect = ProviderResponseError("invalid response")
        factory = Mock()
        controller = self.controller(primary, ("backup-a",), factory)
        with self.assertRaises(ProviderResponseError):
            controller.chat([{"role": "user", "content": "hello"}])
        factory.assert_not_called()

    def test_default_empty_fallback_list_preserves_fail_closed_behavior(self):
        primary = Mock()
        primary.chat.side_effect = ProviderUnavailableError("offline")
        factory = Mock()
        controller = self.controller(primary, (), factory)
        with self.assertRaises(ProviderUnavailableError):
            controller.chat([{"role": "user", "content": "hello"}])
        factory.assert_not_called()

    def test_fallback_count_is_bounded(self):
        with self.assertRaises(RuntimeFallbackConfigurationError):
            self.controller(Mock(), ("a", "b", "c", "d"))

    def test_duplicate_and_primary_fallback_are_rejected(self):
        for models in (("backup", "backup"), ("primary",)):
            with self.subTest(models=models), self.assertRaises(RuntimeFallbackConfigurationError):
                self.controller(Mock(), models)

    def test_invalid_fallback_labels_are_rejected(self):
        for models in (("",), ("backup\n",), ("x" * 129,)):
            with self.subTest(models=models), self.assertRaises(RuntimeFallbackConfigurationError):
                self.controller(Mock(), models)

    def test_string_is_not_accepted_as_fallback_sequence(self):
        with self.assertRaises(RuntimeFallbackConfigurationError):
            self.controller(Mock(), "backup")


if __name__ == "__main__":
    unittest.main()
