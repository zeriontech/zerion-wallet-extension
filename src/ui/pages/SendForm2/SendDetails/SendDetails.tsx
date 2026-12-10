import React from 'react';
import type { CustomConfiguration } from 'src/shared/types/TransactionConfiguration';
import type { Networks } from 'src/modules/networks/Networks';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { Amount } from 'src/modules/zerion-api/types/Amount';
import type { ChainGasPrice } from 'src/modules/ethereum/transactions/gasPrices/types';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import type { SendQuote } from '../useSendTransaction';
import * as styles from './SendDetails.module.css';

export function SendDetails({ inputChain, networks, displayedNetworkFee, isLoading }: {
  inputChain: string;
  networks: Networks;
  sendQuote: SendQuote | null;
  displayedNetworkFee: SendQuote['networkFee'];
  hasNetworkFeeOverride: boolean;
  network: NetworkInfo | null;
  evmTx: IncomingTransaction | null;
  address: string;
  gasPrices: ChainGasPrice | null;
  configuration: CustomConfiguration;
  onConfigurationChange: (configuration: CustomConfiguration) => void;
  userNonce: string | null;
  onNonceChange: (nonce: string | null) => void;
  isLoading: boolean;
  receivedAmount?: Amount | null;
  typedAmount?: string | null;
  tokenSymbol?: string | null;
}) {
  return <div className={styles.detailsContainer}><span>Network Fee</span><span>{isLoading ? 'Loading' : displayedNetworkFee?.amount?.quantity ?? '—'}</span><div>{networks.getChainName({ toString: () => inputChain } as never)}</div></div>;
}
