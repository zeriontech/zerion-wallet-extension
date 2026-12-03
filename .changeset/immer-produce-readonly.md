---
'zerion-wallet': patch
---

Produce results are now typed readonly: writing to (or deleting from) a value returned by `produce()` fails typecheck instead of throwing "Cannot assign to read only property" at runtime.
