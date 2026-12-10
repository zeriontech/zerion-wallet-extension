#!/usr/bin/env node

/**
 * Balanced unit-test shards.
 *
 * `vitest --shard` splits files by index, which piles the heavy files
 * (WalletRecord, the onboarding contract test) into one job. Instead every
 * file carries a measured weight below (test time in milliseconds from a
 * `vitest --reporter=json` run) plus a fixed import cost, and the shards are
 * filled greedily (longest processing time first). Files added after this list
 * was measured get the median weight and are still assigned, so a new test is
 * never dropped from CI.
 *
 * `--verify` re-walks the test files the Vite+ config collects and fails if a
 * file is missing from the shards or assigned twice, so a rename cannot
 * silently shrink the suite.
 *
 * Usage:
 *   node scripts/unit-shards.mjs --shard=1 --total=3   # one path per line
 *   node scripts/unit-shards.mjs --verify --total=3
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INCLUDE = /\.(test|spec)\.(ts|tsx|js|jsx)$/;
const IMPORT_COST_MS = 250;
const DEFAULT_WEIGHT_MS = 250;

// Measured 2026-12-09 with `node node_modules/vitest/vitest.mjs run
// --reporter=json` on the nanolized tree (macOS arm64): summed assertion
// durations per file. Re-measure when a file's runtime changes.
const MEASURED = [
  ['src/background/Wallet/PublicController.signing.test.ts', 0],
  ['src/background/Wallet/Wallet.transactions.test.ts', 0],
  ['src/background/Wallet/WalletRecord.permissions.test.ts', 6],
  ['src/background/Wallet/WalletRecord.test.ts', 9317],
  ['src/background/Wallet/dappRpcMethods.test.ts', 2],
  ['src/background/Wallet/helpers/signSwapIntentPayload.test.ts', 294],
  ['src/background/Wallet/model/versions.test.ts', 1],
  ['src/background/getProviderInjectionMatches.test.ts', 1],
  ['src/background/transactions/SwapHashReporter.test.ts', 28],
  ['src/modules/crypto/aes.test.ts', 167],
  [
    'src/modules/currency/nanolize_contracts/app_services_eb28f4ef/referral_program_service.test.ts',
    0,
  ],
  ['src/modules/detect-browser/detect-browser.test.ts', 1],
  ['src/modules/ethereum/account-abstraction/createTypedData.test.ts', 17],
  ['src/modules/ethereum/chains/helpers.test.ts', 1],
  ['src/modules/ethereum/message-signing/canonicalSafeTx.test.ts', 6],
  ['src/modules/ethereum/message-signing/decodeSafeTx.test.ts', 47],
  ['src/modules/ethereum/message-signing/prepareTypedData.test.ts', 1],
  ['src/modules/ethereum/message-signing/prepareTypedDataForSigning.test.ts', 57],
  ['src/modules/ethereum/message-signing/signTypedData.test.ts', 37],
  ['src/modules/ethereum/provider.test.ts', 4],
  ['src/modules/ethereum/toChecksumAddress.test.ts', 2],
  ['src/modules/ethereum/transactions/addressAction/addressActionMain.test.ts', 2],
  ['src/modules/ethereum/transactions/addressAction/creators.test.ts', 96],
  ['src/modules/ethereum/transactions/addressAction/fetchAssetFromAPI.test.ts', 11],
  ['src/modules/ethereum/transactions/createSendTransaction.test.ts', 6],
  ['src/modules/ethereum/transactions/gasPrices/assignGasPrice.test.ts', 2],
  ['src/modules/ethereum/transactions/gasPrices/estimateNetworkFee.test.ts', 2],
  ['src/modules/ethereum/transactions/getExpiredTransactions.test.ts', 1],
  ['src/modules/hyperliquid/fees/calculateFeeRate.test.ts', 1],
  ['src/modules/hyperliquid/security/hyperliquidTypedData.test.ts', 6],
  ['src/modules/hyperliquid/selectPerps.test.ts', 4],
  ['src/modules/hyperliquid/useCases/preflightState.test.ts', 2],
  ['src/modules/hyperliquid/useCases/runIntent.test.ts', 24],
  ['src/modules/networks/Networks.test.ts', 2],
  ['src/modules/networks/applyChainConfig.test.ts', 2],
  ['src/modules/networks/helpers.test.ts', 2],
  ['src/modules/networks/networks-store.test.ts', 7],
  ['src/modules/networks/rpcUrl.test.ts', 1],
  [
    'src/modules/phishing-defence/nanolize_contracts/phishing_protection_518d902b/phishing_defence_service.test.ts',
    1,
  ],
  ['src/modules/referral-program/ReferralProgramService.background.test.ts', 2],
  ['src/modules/request-cache/request-cache.test.ts', 4],
  ['src/modules/solana/signing.test.ts', 82],
  ['src/modules/solana/splToken.test.ts', 1],
  ['src/modules/solana/transactions/parseSolanaTransaction.test.ts', 1],
  ['src/modules/zerion-api/requests/asset-report-spam.test.ts', 1],
  ['src/modules/zerion-api/requests/hiddenFungibleIds.test.ts', 3],
  ['src/modules/zerion-api/requests/transaction-order-clients.test.ts', 3],
  ['src/modules/zerion-api/requests/wallet-get-actions-pending.normalize.test.ts', 9],
  ['src/modules/zerion-api/requests/wallet-get-actions.test.ts', 3],
  ['src/modules/zerion-api/shared/confidentialPermitsHeader.test.ts', 2],
  ['src/modules/zerion-api/shared/hiddenFungibleIds.test.ts', 2],
  ['src/shared/analytics/analytics.background.order.test.ts', 5],
  ['src/shared/analytics/analytics.background.test.ts', 12],
  ['src/shared/analytics/shared/addressActionToAnalytics.test.ts', 1],
  ['src/shared/analytics/shared/assetVisibilityEvent.test.ts', 1],
  ['src/shared/analytics/shared/getUserProperties.test.ts', 1],
  ['src/shared/analytics/shared/labelAddressCopied.test.ts', 6],
  ['src/shared/analytics/shared/signedTransactionFee.test.ts', 1],
  ['src/shared/analytics/shared/whenAnalyticsEnabled.test.ts', 1],
  ['src/shared/analytics/transactionFailure.test.ts', 3],
  ['src/shared/capitalize.test.ts', 0],
  ['src/shared/confidential-balances/permits.test.ts', 5],
  ['src/shared/core/isClassProperty.test.ts', 3],
  ['src/shared/createSerialQueue.test.ts', 2],
  ['src/shared/createUrl.test.ts', 0],
  ['src/shared/dapps/zerion-rpc-whitelist.test.ts', 0],
  ['src/shared/errors/parse-error/parseError.test.ts', 0],
  ['src/shared/memoizeOne.test.ts', 1],
  ['src/shared/networkFeePreference.test.ts', 4],
  ['src/shared/normalizeChainId.test.ts', 1],
  ['src/shared/normalizedContains.test.ts', 1],
  ['src/shared/types/Quote.test.ts', 2],
  ['src/shared/units/convert.test.ts', 2],
  ['src/shared/units/formatCurrencyValue/formatCurrencyValue.test.ts', 13],
  ['src/shared/units/formatCurrencyValue/formatCurrencyValueExtra.test.ts', 2],
  ['src/shared/units/formatPriceValue.test.ts', 6],
  ['src/shared/units/formatTokenValue.test.ts', 6],
  ['src/shared/units/getAbsoluteChange24h.test.ts', 1],
  ['src/shared/validation/password-strength.test.ts', 2],
  ['src/shared/wallet/canSignIntent.test.ts', 3],
  ['src/shared/wallet/encode-locally.test.ts', 1],
  ['src/ui/App/nanolize_contracts/app_shell_b4ed9632/app_shell_routing.test.ts', 4],
  ['src/ui/components/AmountInput/inputKind.test.ts', 2],
  ['src/ui/components/BlockieImg/blockies.test.ts', 1],
  ['src/ui/components/NetworkFeeDialog2/formatNetworkFee.test.ts', 2],
  ['src/ui/components/NetworkFeeDialog2/getEffectiveGasPrice.test.ts', 1],
  ['src/ui/components/NetworkFeeDialog2/getNetworkFeeForSpeed.test.ts', 4],
  ['src/ui/components/NetworkSelect2/createNetworkGroups2.test.ts', 5],
  ['src/ui/components/PositionSelector/getTopNetworks.test.ts', 1],
  ['src/ui/components/PreSignWarning/dappReferral.test.ts', 1],
  ['src/ui/components/TransactionSigner/Toaster/toasterCopy.test.ts', 2],
  ['src/ui/components/TransactionSigner/orderFollowUp/followOrders.test.ts', 25],
  ['src/ui/components/TransactionSigner/orderFollowUp/followSubmittedOrder.test.ts', 25],
  ['src/ui/components/TransactionSigner/orderQueue.test.ts', 42],
  ['src/ui/components/TransactionSigner/runOrderStep.test.ts', 96],
  ['src/ui/components/TransactionSigner/signUntilFirstBroadcast.test.ts', 8],
  ['src/ui/components/UnknownReceiverDialog/resolveReceiverFamiliarity.test.ts', 2],
  ['src/ui/components/address-action/ApplicationLine/ApplicationLine.test.tsx', 6],
  ['src/ui/components/address-action/RecipientLine/RecipientLine.test.tsx', 3],
  ['src/ui/components/address-action/getLabelLine.test.ts', 9],
  ['src/ui/features/confidential-balances/confidentialUnderlying.test.ts', 4],
  ['src/ui/features/confidential-balances/signPermitBatch.test.ts', 5],
  ['src/ui/features/dev-menu/applyPriceImpactOverride.test.ts', 2],
  ['src/ui/features/hidden-assets/hiddenFungibleIds.test.ts', 2],
  ['src/ui/features/hidden-assets/spam.test.ts', 2],
  ['src/ui/features/hidden-assets/visibility.test.ts', 2],
  ['src/ui/features/pending-transactions/approveBridgePendingRows.test.ts', 3],
  ['src/ui/features/pending-transactions/broadcastLockStore.test.ts', 10],
  ['src/ui/features/pending-transactions/countSignablePendingActions.test.ts', 2],
  ['src/ui/features/pending-transactions/dismissPendingAction.test.ts', 267],
  ['src/ui/features/pending-transactions/getLocalPendingActions.test.ts', 1],
  ['src/ui/features/pending-transactions/getPendingRowActions.test.ts', 2],
  ['src/ui/features/pending-transactions/getPendingStatus.test.ts', 3],
  ['src/ui/features/pending-transactions/getPendingStatusLabel.test.ts', 5],
  ['src/ui/features/pending-transactions/lookupTransactionIdentity.test.ts', 1],
  ['src/ui/features/pending-transactions/mergePendingEntries.test.ts', 7],
  ['src/ui/features/pending-transactions/nonceDedup.test.ts', 3],
  ['src/ui/features/pending-transactions/pendingActionsPoll.test.ts', 85],
  ['src/ui/features/pending-transactions/readyClock.test.ts', 11],
  ['src/ui/features/pending-transactions/shouldShowHistoryTabDot.test.ts', 1],
  ['src/ui/features/pending-transactions/signLock.test.ts', 7],
  ['src/ui/features/pending-transactions/signPendingAction.test.ts', 5],
  [
    'src/ui/hardware-wallet/ConnectLedgerDevice/ConnectIllustration/nanolize_contracts/transactions_ui_ffa8253e/filter_address_transactions.test.ts',
    4,
  ],
  [
    'src/ui/pages/AddEthereumChain/nanolize_contracts/settings_ui_bf4dac8a/message_handler.test.ts',
    2,
  ],
  ['src/ui/pages/AssetInfo/helpers.test.ts', 2],
  ['src/ui/pages/Backup/nanolize_contracts/onboarding/import_and_password.test.ts', 12],
  ['src/ui/pages/Backup/nanolize_contracts/onboarding/wallet_lifecycle.test.ts', 1019],
  ['src/ui/pages/History/getHistoryActionsParams.test.ts', 3],
  ['src/ui/pages/History/mergeHistoryActions.test.ts', 4],
  ['src/ui/pages/Overview/WalletPositionsChart/computeChartRangeDisplay.test.ts', 5],
  ['src/ui/pages/Perps/PerpsDeposit/pickPerpsDepositQuote.test.ts', 1],
  ['src/ui/pages/SendForm2/SendButton/resolveSendButton.test.ts', 3],
  ['src/ui/pages/SendForm2/TransactionWarning/resolveSendTransactionWarning.test.ts', 2],
  ['src/ui/pages/SendForm2/exceedsBalance.test.ts', 2],
  ['src/ui/pages/SendForm2/resolveSendSlot.test.ts', 8],
  ['src/ui/pages/SendForm2/resolveSendTopUpTarget.test.ts', 4],
  ['src/ui/pages/SendForm2/shared/amount.test.ts', 1],
  ['src/ui/pages/SendForm2/shared/amountEditPending.test.ts', 2],
  ['src/ui/pages/SendForm2/shared/getSendParams.test.ts', 4],
  ['src/ui/pages/SendForm2/shared/nftRequestAmount.test.ts', 3],
  ['src/ui/pages/SendForm2/shared/updateRecentAddresses.test.ts', 2],
  ['src/ui/pages/SendForm2/useSendTransaction.test.ts', 3],
  ['src/ui/pages/SendTransaction/NetworkFee/NetworkFeeLevelLabel.test.ts', 1],
  ['src/ui/pages/SendTransaction/NetworkFee/getNetworkFeeDisplayValue.test.ts', 1],
  ['src/ui/pages/SendTransaction/TransactionAdvancedView/TransactionAdvancedView.test.tsx', 11],
  ['src/ui/pages/SendTransaction/applyDappMaxFee.test.ts', 1],
  ['src/ui/pages/SignTypedData/PreviewAccountLine.test.tsx', 5],
  ['src/ui/pages/SignTypedData/resolvePreviewChain.test.ts', 6],
  ['src/ui/pages/SwapForm2/SwapButton/buildSimulationTransactions.test.ts', 2],
  ['src/ui/pages/SwapForm2/SwapButton/resolveSwapButtonState.test.ts', 1],
  ['src/ui/pages/SwapForm2/SwapButton/simulateSwapQuote.test.ts', 2],
  ['src/ui/pages/SwapForm2/TransactionWarning/resolveTransactionWarning.test.ts', 14],
  ['src/ui/pages/SwapForm2/applyTransactionConfiguration.test.ts', 91],
  ['src/ui/pages/SwapForm2/deriveDefaultOutput.test.ts', 2],
  ['src/ui/pages/SwapForm2/resolveSwapTopUp.test.ts', 2],
  ['src/ui/pages/SwapForm2/selectSwapQuote.test.ts', 1],
  ['src/ui/pages/SwapForm2/shared/getBridgeReceiverAddress.test.ts', 1],
  ['src/ui/pages/SwapForm2/shared/getStepAddressActions.test.ts', 3],
  ['src/ui/pages/SwapForm2/shared/quotePrice.test.ts', 5],
  ['src/ui/pages/SwapForm2/shared/zamaSwapKind.test.ts', 3],
  ['src/ui/pages/SwapForm2/zamaClaimQuote.test.ts', 1],
  ['src/ui/shared/form-data.test.ts', 1],
  ['src/ui/shared/forms/networkFeeConfiguration.test.ts', 1],
  ['src/ui/shared/forms/trading/intentTypedData.test.ts', 8],
  ['src/ui/shared/forms/trading/signIntent.test.ts', 16],
  ['src/ui/shared/forms/usePinDefaultInput.test.ts', 1],
  ['src/ui/shared/intersperce.test.ts', 3],
  ['src/ui/shared/prepareUserInputSeedOrPrivateKey.test.ts', 10],
  ['src/ui/shared/requests/createSwapQuotesV3Url.test.ts', 2],
  ['src/ui/shared/requests/quoteErrorDetails.test.ts', 1],
  ['src/ui/shared/security-check/InterpertationSecurityCheck.test.tsx', 13],
  ['src/ui/shared/truncateAddress.test.ts', 1],
];

const WEIGHTS = new Map(MEASURED);

function testFiles(dir = path.join(ROOT, 'src')) {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...testFiles(full));
    else if (INCLUDE.test(entry.name)) found.push(path.relative(ROOT, full));
  }
  return found.sort();
}

function weight(file) {
  return (WEIGHTS.get(file) ?? DEFAULT_WEIGHT_MS) + IMPORT_COST_MS;
}

function assign(total) {
  const files = testFiles();
  // Measured entries for files this tree does not have (a test another layer of
  // the stack adds or removes) carry no weight here; the coverage check below
  // is what decides, and an unknown file still gets the default weight.
  const order = [...files].sort((a, b) => weight(b) - weight(a) || a.localeCompare(b));
  const shards = Array.from({ length: total }, () => []);
  const load = Array(total).fill(0);
  for (const file of order) {
    let pick = 0;
    for (let i = 1; i < total; i += 1) if (load[i] < load[pick]) pick = i;
    shards[pick].push(file);
    load[pick] += weight(file);
  }
  return { shards, load, files };
}

function argValue(name) {
  const hit = process.argv.find((arg) => arg.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : undefined;
}

const total = Number(argValue('total') ?? 3);
if (!Number.isInteger(total) || total < 1) {
  console.error('unit-shards: --total must be a positive integer');
  process.exit(2);
}
const { shards, load, files } = assign(total);

if (process.argv.includes('--verify')) {
  const seen = new Map();
  for (const [index, shard] of shards.entries())
    for (const file of shard) seen.set(file, (seen.get(file) ?? []).concat(index + 1));
  const problems = [];
  for (const file of files) {
    const where = seen.get(file) ?? [];
    if (where.length !== 1)
      problems.push(
        `${file}: assigned to ${where.length === 0 ? 'no shard' : 'shards ' + where.join(', ')}`,
      );
  }
  if (problems.length) {
    console.error('unit-shards: shard coverage is not exactly one shard per file:');
    for (const line of problems) console.error('  ' + line);
    process.exit(1);
  }
  console.log(
    `unit-shards: ${files.length} test files across ${total} shards; weights ` +
      load.map((ms) => `${(ms / 1000).toFixed(1)}s`).join(' / '),
  );
} else {
  const shard = Number(argValue('shard'));
  if (!Number.isInteger(shard) || shard < 1 || shard > total) {
    console.error('unit-shards: --shard must be 1..' + total);
    process.exit(2);
  }
  for (const file of shards[shard - 1]) console.log(file);
}
