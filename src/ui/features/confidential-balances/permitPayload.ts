import type { Permit } from 'src/modules/zerion-api/requests/wallet-prepare-permits';
export class UntrustedPermitPayloadError extends Error {
  name = 'UntrustedPermitPayloadError';
  constructor() { super('The decryption permit does not match the contracts issued by the backend'); }
}
export function validatePermitPayload(permit: Permit): void {
  const { domain, message, primaryType } = permit.eip712;
  const contracts = message.contractAddresses;
  const issued = new Set(permit.contracts.map((address) => address.toLowerCase()));
  if (
    primaryType !== 'UserDecryptRequestVerification' ||
    domain.name !== 'Decryption' ||
    !Array.isArray(contracts) ||
    contracts.some((address) => typeof address !== 'string' || !issued.has(address.toLowerCase()))
  ) throw new UntrustedPermitPayloadError();
}
