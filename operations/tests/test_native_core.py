import os
import unittest

from native_core import NATIVE_CORE_AVAILABLE, native_core_status, validate_message


class NativeCoreTests(unittest.TestCase):
    def test_accepts_ascii(self):
        self.assertIn(validate_message("DR-DK native core"), {"c", "python-fallback"})

    def test_accepts_bengali_utf8(self):
        self.assertIn(validate_message("ডায়মন্ড কিং"), {"c", "python-fallback"})

    def test_rejects_empty_message(self):
        with self.assertRaisesRegex(ValueError, "empty"):
            validate_message("   ")

    def test_rejects_overlong_message(self):
        with self.assertRaisesRegex(ValueError, "8000"):
            validate_message("x" * 8001)

    def test_rejects_embedded_nul(self):
        with self.assertRaisesRegex(ValueError, "NUL"):
            validate_message("hello\x00world")

    def test_rejects_non_text_input(self):
        with self.assertRaises(TypeError):
            validate_message(123)

    def test_ci_uses_compiled_c_library_when_configured(self):
        if not os.environ.get("DRDK_C_CORE_LIBRARY"):
            self.skipTest("No explicit C library configured outside the native CI job")
        self.assertTrue(NATIVE_CORE_AVAILABLE)
        self.assertEqual(native_core_status()["engine"], "C native core")
        self.assertEqual(validate_message("ডায়মন্ড কিং"), "c")


if __name__ == "__main__":
    unittest.main()
