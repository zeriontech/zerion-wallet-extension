---
'zerion-wallet': patch
---

Swap: keep the security-check loader shield-shaped in production builds. The `url:` SVG asset is inlined as a `data:image/svg+xml` URL whose attributes contain single quotes; the unquoted CSS `url()` token was terminated by that quote, so `mask-image` was dropped and the rotating gradient rendered as a square.
