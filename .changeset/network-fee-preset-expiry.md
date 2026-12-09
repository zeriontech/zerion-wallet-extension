---
'zerion-wallet': patch
---

Swap/Send: a non-default network-fee pick (Slow) now expires 24 hours after it was picked and falls back to Fast, matching the existing 24-hour expiry of a Custom fee. Saved presets without a timestamp also fall back to Fast.
