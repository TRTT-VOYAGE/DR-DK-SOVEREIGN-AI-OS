# TRTT LOOP Adapter Boundaries

Adapters are interfaces only until an implementation is separately approved and tested. A connector being available does not mean TRTT LOOP may use it for every target.

The GitHub adapter is limited to repository/PR reads and feature-branch operations allowed by the active authorization. It must not merge, self-approve, bypass checks or alter repository settings. Spider Web, GUP, CHECKS, BUILD and EVIDENCE adapters exchange versioned payload references, not private credentials or unbounded raw data.
