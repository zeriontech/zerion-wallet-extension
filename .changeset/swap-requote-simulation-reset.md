---
'zerion-wallet': patch
---

Reset the swap security check whenever the selected quote is re-requested. A 20-second price refresh or a refetch after an expired quote now clears the previous simulation result and its warning, and the button returns to its initial state; the next tap simulates the new quote instead of signing the old one. Signing is only possible for the exact quote and transactions the current simulation belongs to.
