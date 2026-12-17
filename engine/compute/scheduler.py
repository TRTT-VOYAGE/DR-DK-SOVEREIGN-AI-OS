"""Bounded dependency-aware scheduler for explicitly registered in-process handlers."""

from __future__ import annotations

from concurrent.futures import FIRST_COMPLETED, Future, ThreadPoolExecutor, wait
from dataclasses import dataclass
from typing import Any, Callable, Mapping, Sequence

from .contracts import WorkStatus, WorkUnit


@dataclass(frozen=True)
class TaskOutcome:
    work_id: str
    status: WorkStatus
    lane: str
    result: Any = None
    error_type: str | None = None


class TaskScheduler:
    """Run a validated DAG using only caller-supplied, allowlisted handlers.

    Payloads and handler results are returned to the caller but are never logged.
    This scheduler does not execute shell commands, issue GitHub writes, or spawn
    remote workers.
    """

    def __init__(self, *, max_concurrency: int = 1):
        if not 1 <= max_concurrency <= 8:
            raise ValueError("max_concurrency must be between 1 and 8.")
        self.max_concurrency = max_concurrency

    @staticmethod
    def _validate(units: Sequence[WorkUnit], handlers: Mapping[str, Callable]) -> dict[str, WorkUnit]:
        indexed: dict[str, WorkUnit] = {}
        for unit in units:
            if unit.work_id in indexed:
                raise ValueError(f"duplicate work_id: {unit.work_id}")
            indexed[unit.work_id] = unit
        for unit in units:
            missing = set(unit.dependencies) - indexed.keys()
            if missing:
                raise ValueError(f"unknown dependencies for {unit.work_id}: {sorted(missing)}")
            if unit.handler_key not in handlers or not callable(handlers[unit.handler_key]):
                raise ValueError(f"unregistered handler: {unit.handler_key}")

        # Kahn's algorithm rejects cycles before any handler can run.
        remaining = {key: set(unit.dependencies) for key, unit in indexed.items()}
        ready = [key for key, deps in remaining.items() if not deps]
        visited = 0
        while ready:
            current = ready.pop()
            visited += 1
            for key, deps in remaining.items():
                if current in deps:
                    deps.remove(current)
                    if not deps:
                        ready.append(key)
        if visited != len(indexed):
            raise ValueError("work-unit dependency graph contains a cycle.")
        return indexed

    def run(
        self,
        units: Sequence[WorkUnit],
        handlers: Mapping[str, Callable[[Mapping[str, Any]], Any]],
    ) -> tuple[TaskOutcome, ...]:
        indexed = self._validate(units, handlers)
        if not indexed:
            return ()

        outcomes: dict[str, TaskOutcome] = {}
        pending = set(indexed)
        running: dict[Future, str] = {}

        with ThreadPoolExecutor(max_workers=self.max_concurrency, thread_name_prefix="drdk-worker") as pool:
            while pending or running:
                # A failed prerequisite blocks descendants without executing them.
                for work_id in tuple(pending):
                    unit = indexed[work_id]
                    failed = any(
                        dependency in outcomes and outcomes[dependency].status is not WorkStatus.SUCCEEDED
                        for dependency in unit.dependencies
                    )
                    if failed:
                        outcomes[work_id] = TaskOutcome(
                            work_id, WorkStatus.BLOCKED, unit.lane.value, error_type="DependencyFailed"
                        )
                        pending.remove(work_id)

                slots = self.max_concurrency - len(running)
                ready_ids = sorted(
                    work_id for work_id in pending
                    if all(dependency in outcomes and outcomes[dependency].status is WorkStatus.SUCCEEDED
                           for dependency in indexed[work_id].dependencies)
                )
                for work_id in ready_ids[:slots]:
                    unit = indexed[work_id]
                    future = pool.submit(handlers[unit.handler_key], dict(unit.payload))
                    running[future] = work_id
                    pending.remove(work_id)

                if running:
                    completed, _ = wait(tuple(running), return_when=FIRST_COMPLETED)
                    for future in completed:
                        work_id = running.pop(future)
                        unit = indexed[work_id]
                        try:
                            result = future.result()
                            outcomes[work_id] = TaskOutcome(
                                work_id, WorkStatus.SUCCEEDED, unit.lane.value, result=result
                            )
                        except Exception as exc:  # noqa: BLE001 - record type only, not message
                            outcomes[work_id] = TaskOutcome(
                                work_id, WorkStatus.FAILED, unit.lane.value,
                                error_type=type(exc).__name__,
                            )
                elif pending:
                    # Defensive stop; a valid acyclic graph should always make progress.
                    for work_id in tuple(pending):
                        unit = indexed[work_id]
                        outcomes[work_id] = TaskOutcome(
                            work_id, WorkStatus.BLOCKED, unit.lane.value, error_type="NoRunnableDependency"
                        )
                        pending.remove(work_id)

        return tuple(outcomes[unit.work_id] for unit in units)
