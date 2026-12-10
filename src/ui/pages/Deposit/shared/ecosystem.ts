import type { OnrampEcosystem } from 'src/modules/zerion-api/types/DepositFlow';
import { getAddressType } from 'src/shared/wallet/classifiers';

export const getOnrampEcosystem = (address: string): OnrampEcosystem => getAddressType(address) === 'solana' ? 'solana' : 'ethereum';
