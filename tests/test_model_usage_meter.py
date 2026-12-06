import threading
import unittest

from model_usage_meter import ModelUsageMeter, UsageMeterError


class ModelUsageMeterTests(unittest.TestCase):
    def test_records_and_aggregates_provider_reported_counts(self):
        meter = ModelUsageMeter()
        meter.record(provider="ollama", model="llama3", input_tokens=7, output_tokens=5, duration_ns=100)
        meter.record(provider="ollama", model="llama3", input_tokens=3, output_tokens=2, duration_ns=50)
        snapshot = meter.snapshot()
        self.assertEqual(snapshot["request_count"], 2)
        self.assertEqual(snapshot["input_tokens"], 10)
        self.assertEqual(snapshot["output_tokens"], 7)
        self.assertEqual(snapshot["total_tokens"], 17)
        self.assertEqual(snapshot["duration_ns"], 150)
        self.assertEqual(snapshot["series"][0]["total_tokens"], 17)

    def test_snapshot_explicitly_excludes_request_content_and_cost_claims(self):
        meter = ModelUsageMeter()
        meter.record(provider="ollama", model="llama3", input_tokens=1, output_tokens=1)
        snapshot = meter.snapshot()
        self.assertFalse(snapshot["prompt_content_stored"])
        self.assertFalse(snapshot["response_content_stored"])
        self.assertFalse(snapshot["user_identifiers_stored"])
        self.assertEqual(snapshot["storage"], "process_memory_only")
        self.assertEqual(snapshot["cost_estimation"], "unavailable_without_explicit_provider_pricing")

    def test_invalid_counts_and_labels_are_rejected(self):
        meter = ModelUsageMeter()
        for value in (-1, True, 1.5, "2"):
            with self.subTest(value=value), self.assertRaises(UsageMeterError):
                meter.record(provider="ollama", model="llama3", input_tokens=value, output_tokens=0)
        for provider, model in (("", "llama3"), ("ollama", ""), ("ollama\n", "llama3")):
            with self.subTest(provider=provider, model=model), self.assertRaises(UsageMeterError):
                meter.record(provider=provider, model=model, input_tokens=0, output_tokens=0)

    def test_series_cardinality_is_bounded(self):
        meter = ModelUsageMeter(max_series=1)
        meter.record(provider="ollama", model="llama3", input_tokens=1, output_tokens=1)
        with self.assertRaises(UsageMeterError):
            meter.record(provider="ollama", model="mistral", input_tokens=1, output_tokens=1)

    def test_counter_overflow_fails_closed_without_partial_update(self):
        meter = ModelUsageMeter()
        meter.record(provider="ollama", model="llama3", input_tokens=0, output_tokens=0)
        with meter._lock:
            meter._series[("ollama", "llama3")]["input_tokens"] = (2 ** 53) - 1
        with self.assertRaises(UsageMeterError):
            meter.record(provider="ollama", model="llama3", input_tokens=1, output_tokens=0)
        self.assertEqual(meter.snapshot()["request_count"], 1)

    def test_concurrent_updates_are_not_lost(self):
        meter = ModelUsageMeter()
        workers = [threading.Thread(target=lambda: [
            meter.record(provider="ollama", model="llama3", input_tokens=1, output_tokens=2)
            for _ in range(100)
        ]) for _ in range(8)]
        for worker in workers:
            worker.start()
        for worker in workers:
            worker.join()
        snapshot = meter.snapshot()
        self.assertEqual(snapshot["request_count"], 800)
        self.assertEqual(snapshot["input_tokens"], 800)
        self.assertEqual(snapshot["output_tokens"], 1600)


if __name__ == "__main__":
    unittest.main()
