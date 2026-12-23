---
'zerion-wallet': patch
---

Hyperliquid funding: after Enable trading in a wallet with no funds on Hyperliquid (perps, spot or a unified account), offer a funding sheet that ranks bridgeable balances and routes them to USDC on Hyperliquid, then reuse the Perps deposit approval and completion flow with the standard swap-style fee details.
