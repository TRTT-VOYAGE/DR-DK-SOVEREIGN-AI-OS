# TRTT LOOP Lifecycle

1. LOOP BOSS validates the trigger, authorization and repository scope.
2. LOOP BOSS creates a unique task envelope and idempotency key.
3. TRTT LOOP executes CONNECT and PLAN; invalid or ambiguous scope returns HOLD.
4. BUILD implements only the approved plan on a feature branch.
5. CHECK evaluates exact-head checks, diff, tests and review requirements.
6. VERIFY reads back repository/PR state and links evidence.
7. REPORT returns a phase summary and outstanding Owner action.
8. REPEAT is allowed only after the current session is terminal and a new task is independently authorized.

## Terminal states

- `COMPLETED`: all required phases have evidence-backed success; does not imply merge or deployment.
- `HOLD`: a policy, authorization, review or evidence gate is unresolved.
- `BLOCKED`: an external dependency or technical blocker prevents safe progress.
- `FAILED`: a required operation failed and cannot safely continue.
- `CANCELLED`: LOOP BOSS or Owner cancelled the session.

A session cannot move from a terminal state back to an active phase. Start a new authorized task instead.
