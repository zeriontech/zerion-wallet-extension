---
'zerion-wallet': patch
---

Swap: key the blue "Blockaid does not support this network" card to the chain's simulation support instead of simulation gaps, and show the "unable to simulate" copy when a supported chain returns no interpreted action. Compare the simulated output to the quote's guaranteed `minimumOutputAmount` (same-chain only, exact units, equality passes), summing matching incoming transfers, so CowSwap fills at the minimum no longer raise a false "Output amount mismatch".
