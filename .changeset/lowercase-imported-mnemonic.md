---
'zerion-wallet': patch
---

Import: recovery phrases entered with capital letters are normalized to lowercase before validation and derivation, so Solana wallets are derived from the same phrase as EVM wallets.
