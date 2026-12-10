export function getHyperliquidSignedMessageProperties(value: { chain?: string; type?: string }) { return { chain: value.chain, signature_type: value.type }; }
