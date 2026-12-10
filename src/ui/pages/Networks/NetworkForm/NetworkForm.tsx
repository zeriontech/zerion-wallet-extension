import React, { useId } from 'react';
import type { AddEthereumChainParameter } from 'src/modules/ethereum/types/AddEthereumChainParameter';
import type { ChainId } from 'src/modules/ethereum/transactions/ChainId';
import { isCustomNetworkId, toCustomNetworkId } from 'src/modules/ethereum/chains/helpers';
import { normalizeChainId } from 'src/shared/normalizeChainId';

export function Field({
  label,
  error,
  ...props
}: { label: React.ReactNode; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <label htmlFor={id}>
      {label}
      <input id={id} {...props} />
      {error && <small role="alert">{error}</small>}
    </label>
  );
}

export function NetworkForm({
  chain,
  chainConfig,
  submitText = 'Save',
  isSubmitting,
  onSubmit,
  onCancel,
  onReset,
  onRemoveFromVisited,
  restrictedChainIds,
  disabledFields,
}: {
  chain?: string | null;
  chainConfig: AddEthereumChainParameter;
  isSubmitting: boolean;
  submitText?: string;
  onSubmit: (chain: string, result: AddEthereumChainParameter) => void;
  onCancel: () => void;
  onReset?: () => void;
  onRemoveFromVisited?: () => void;
  footerRenderArea?: string;
  restrictedChainIds: Set<ChainId>;
  disabledFields: null | Set<string>;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const chainId = normalizeChainId(String(data.get('chainId') ?? chainConfig.chainId));
        if (restrictedChainIds.has(chainId as ChainId)) return;
        const result: AddEthereumChainParameter = {
          chainId,
          chainName: String(data.get('chainName') ?? chainConfig.chainName),
          rpcUrls: [String(data.get('rpcUrls[]') ?? chainConfig.rpcUrls[0])],
          nativeCurrency: {
            name: String(data.get('nativeCurrency.name') ?? chainConfig.nativeCurrency.name),
            symbol: String(data.get('nativeCurrency.symbol') ?? chainConfig.nativeCurrency.symbol),
            decimals: Number(
              data.get('nativeCurrency.decimals') ?? chainConfig.nativeCurrency.decimals,
            ),
          },
          blockExplorerUrls: data.get('blockExplorerUrls[]')
            ? [String(data.get('blockExplorerUrls[]'))]
            : undefined,
          hidden: data.get('hidden') === 'on',
          is_testnet: data.get('is_testnet') === 'on',
        };
        onSubmit(
          !chain || isCustomNetworkId(chain) ? toCustomNetworkId(result.chainId) : chain,
          result,
        );
      }}
    >
      <Field
        label="Network Name"
        name="chainName"
        defaultValue={chainConfig.chainName}
        disabled={disabledFields?.has('chainName')}
        required
      />
      <Field
        label="RPC URL"
        name="rpcUrls[]"
        type="url"
        defaultValue={chainConfig.rpcUrls[0]}
        required
      />
      <Field
        label="Chain ID"
        name="chainId"
        defaultValue={chainConfig.chainId}
        disabled={disabledFields?.has('chainId')}
        required
      />
      <Field
        label="Currency Symbol"
        name="nativeCurrency.symbol"
        defaultValue={chainConfig.nativeCurrency.symbol}
        required
      />
      <Field
        label="Currency Name"
        name="nativeCurrency.name"
        defaultValue={chainConfig.nativeCurrency.name}
        required
      />
      <Field
        label="Currency Decimals"
        name="nativeCurrency.decimals"
        type="number"
        defaultValue={chainConfig.nativeCurrency.decimals}
        required
      />
      <Field
        label="Block Explorer URL"
        name="blockExplorerUrls[]"
        type="url"
        defaultValue={chainConfig.blockExplorerUrls?.[0]}
      />
      <label>
        <input name="is_testnet" type="checkbox" defaultChecked={chainConfig.is_testnet} />
        Testnet
      </label>
      <button type="button" onClick={onCancel}>
        Cancel
      </button>
      <button disabled={isSubmitting}>{isSubmitting ? 'Loading...' : submitText}</button>
      {onReset && (
        <button type="button" onClick={onReset}>
          Reset
        </button>
      )}
      {onRemoveFromVisited && (
        <button type="button" onClick={onRemoveFromVisited}>
          Remove
        </button>
      )}
    </form>
  );
}
