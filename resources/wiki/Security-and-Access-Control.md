# Security and Access Control

Apply least privilege; separate secrets from source; use approved secret stores and rotate exposed credentials; explicitly authorize cross-repo writes/deployments; retain branch protections and required checks; validate webhook signatures and payload schemas; log actor, scope, decision, and result; enforce tenant isolation and data minimization.

## Private Vault
Never store secrets in plaintext or expose them through public repos, logs, artifacts, or AI prompts. Verify visibility, encryption, key management, backup/restore, and access controls before sensitive use.

## Incident response
Stop affected automation, revoke/rotate exposed credentials, inspect logs, document impact, and verify recovery. These are requirements, not proof of implementation; mark controls NOT VERIFIED until tested.