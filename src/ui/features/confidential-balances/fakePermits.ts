import type { Permit } from 'src/modules/zerion-api/requests/wallet-prepare-permits';
const CHAINS = [['ethereum', '0x1'], ['base', '0x2105'], ['arbitrum', '0xa4b1']] as const;
export function createFakePermits(address: string): Permit[] {
  const expireAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  return CHAINS.map(([chain, chainId], index) => {
    const contract = `0x${String(index + 1).padStart(40, '0')}`;
    return {
      chain, contracts: [contract], expireAt,
      eip712: {
        types: {
          EIP712Domain: [
            { name: 'name', type: 'string' }, { name: 'version', type: 'string' },
            { name: 'chainId', type: 'uint256' }, { name: 'verifyingContract', type: 'address' },
          ],
          UserDecryptRequestVerification: [
            { name: 'holder', type: 'address' }, { name: 'contractAddresses', type: 'address[]' }, { name: 'expiresAt', type: 'uint256' },
          ],
        },
        primaryType: 'UserDecryptRequestVerification',
        domain: { name: 'Decryption', version: '1', chainId, verifyingContract: contract, salt: null },
        message: { holder: address, contractAddresses: [contract], expiresAt: Math.floor(Date.parse(expireAt) / 1000) },
      },
    };
  });
}
