import {
  pickHighestNonGray,
  readSimulationStatus,
  readSimulationWarnings,
  severityToVariant,
} from 'src/ui/components/PreSignWarning/simulationWarningHelpers';
import type {
  ResolvedTransactionWarning,
  SimulationResult,
} from 'src/ui/components/PreSignWarning/simulationWarningHelpers';
import type { TransactionPrepareError } from 'src/modules/zerion-api/types/TransactionPrepareError';

export type { ResolvedTransactionWarning, SimulationResult };

export function getSendErrorCopy(
  error: TransactionPrepareError,
  context: { assetSymbol?: string | null; nativeAssetSymbol?: string | null },
): { title: string; description: string | null } {
  if (error.code === 1) {
    return {
      title: context.assetSymbol
        ? `Insufficient ${context.assetSymbol} balance`
        : 'Insufficient balance',
      description: null,
    };
  }
  if (error.code === 2) {
    return {
      title: context.nativeAssetSymbol
        ? `Insufficient ${context.nativeAssetSymbol} for gas`
        : 'Insufficient balance for gas',
      description: null,
    };
  }
  return { title: error.message, description: null };
}

export function resolveSendTransactionWarning({
  simulationResult,
  backendError = null,
  assetSymbol = null,
  nativeAssetSymbol = null,
}: {
  simulationResult: SimulationResult;
  backendError?: TransactionPrepareError | null;
  assetSymbol?: string | null;
  nativeAssetSymbol?: string | null;
}): ResolvedTransactionWarning {
  if (backendError) {
    const copy = getSendErrorCopy(backendError, { assetSymbol, nativeAssetSymbol });
    return {
      warning: { variant: 'error', title: copy.title, description: copy.description ?? undefined },
      unverified: false,
      blocksAutoSign: true,
      dangerTitle: null,
    };
  }
  const warnings = readSimulationWarnings(simulationResult);
  const unverified = warnings.some(({ severity }) => severity === 'Gray');
  const highest = pickHighestNonGray(warnings);
  if (highest) {
    return {
      warning: {
        variant: severityToVariant(highest.severity),
        title: highest.title,
        description: highest.description || undefined,
      },
      unverified,
      blocksAutoSign: true,
      dangerTitle: 'Proceed Anyway',
    };
  }
  if (readSimulationStatus(simulationResult) === 'failed') {
    return {
      warning: {
        variant: 'error',
        title: 'Transaction will fail',
        description:
          'The simulation reverted. Submitting this transaction will likely fail and waste gas.',
      },
      unverified,
      blocksAutoSign: true,
      dangerTitle: 'Proceed Anyway',
    };
  }
  return { warning: null, unverified, blocksAutoSign: unverified, dangerTitle: null };
}
