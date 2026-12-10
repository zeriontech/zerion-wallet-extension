const paths = {
  bip44: [(i: number) => `m/44'/60'/0'/0/${i}`, /(?:m\/)?44'\/60'\/0'\/0\/(\d+)/],
  ledgerLive: [(i: number) => `m/44'/60'/${i}'/0/0`, /(?:m\/)?44'\/60'\/(\d+)'\/0\/0/],
  ledger: [(i: number) => `m/44'/60'/0'/${i}`, /(?:m\/)?44'\/60'\/0'\/(\d+)/],
  solanaBip44Change: [(i: number) => `m/44'/501'/${i}'/0'`, /(?:m\/)?44'\/501'\/(\d+)'\/0'/],
  solanaBip44: [(i: number) => `m/44'/501'/${i}'`, /(?:m\/)?44'\/501'\/(\d+)'/],
  solanaDeprecated: [(i: number) => `m/501'/${i}'/0'/0'`, /(?:m\/)?501'\/(\d+)'\/0'\/0'/],
} as const;
export type DerivationPathType = keyof typeof paths;
export const getAccountPathEthereum = (index: number) => paths.bip44[0](index);
export const isSolanaPath = (path: string) => Object.entries(paths).some(([name, value]) => name.startsWith('solana') && value[1].test(path));
export const getAccountPath = (type: DerivationPathType, index: number) => paths[type][0](index);
export const getIndexFromPath = (path: string, type: DerivationPathType = 'bip44') => Number(path.match(paths[type][1])?.[1] || 0);
export const inferIndexFromDerivationPath = (path: string) => { for (const [, pattern] of Object.values(paths)) { const match = path.match(pattern); if (match) return Number(match[1]); } return 0; };
