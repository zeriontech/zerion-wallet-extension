---
'zerion-wallet': patch
---

Simulate exactly the transaction that is signed: sites can only set standard transaction fields, call data sent as `input` is treated as `data`, and a request where the two differ is declined.
