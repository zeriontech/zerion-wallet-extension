import { ethers } from 'ethers';
import { emitter } from 'src/background/events';
import { INTERNAL_ORIGIN, INTERNAL_SYMBOL_CONTEXT } from 'src/background/constants';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.background';
import { isSolanaAddress } from 'src/modules/solana/shared';
import { getError } from 'src/shared/errors/getError';
import { invariant } from 'src/shared/invariant';
import { isEthereumAddress } from 'src/shared/isEthereumAddress';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import type { Wallet } from 'src/shared/types/Wallet';
import type { WalletContainer } from 'src/shared/types/WalletContainer';
import { isSignerContainer } from 'src/shared/types/validators';
import { getReferralSignerAddresses } from './getReferralSignerAddresses';
import {
  readSavedReferrerData,
  saveReferrerData,
} from './storage';

interface ReferrerData {
  referralCode: string;
  [key: string]: unknown;
}

interface ReferralApi {
  checkReferral(input: { referralCode: string }): Promise<{ data: ReferrerData }>;
  referWallet(input: {
    address: string;
    referralCode: string;
    signature: string;
  }): Promise<unknown>;
}

class ReferralProgramService {
  private getWallet: (() => Wallet) | null = null;

  initialize(options: { getWallet: () => Wallet }) {
    this.getWallet = options.getWallet;
    emitter.on('walletCreated', ({ walletContainer }) => {
      void this.applyReferralCodeToWallet({ walletContainer });
    });
  }

  async signReferralMessage(input: { address: string; referralCode: string }) {
    invariant(this.getWallet, "Options aren't expected to become null");
    const wallet = this.getWallet();
    const address = normalizeAddress(input.address);
    const message = `${address} -> ${input.referralCode}`;
    try {
      if (isSolanaAddress(address)) {
        const result = await wallet.solana_signMessageWithAddress({
          params: {
            signerAddress: address,
            messageHex: ethers.hexlify(ethers.toUtf8Bytes(message)),
            initiator: INTERNAL_ORIGIN,
            clientScope: 'Referral Program',
          },
          context: { origin: INTERNAL_ORIGIN },
        });
        return result.signatureSerialized;
      }
      if (isEthereumAddress(address)) {
        return await wallet.signMessage({
          params: {
            signerAddress: address,
            message,
            messageContextParams: {
              initiator: INTERNAL_ORIGIN,
              clientScope: 'Referral Program',
            },
          },
          context: { origin: INTERNAL_ORIGIN },
        });
      }
      throw new Error(`Unexpected address types: ${address}`);
    } catch (error) {
      emitter.emit('globalError', {
        name: 'signing_error',
        message: getError(error).message,
      });
      throw error;
    }
  }

  async signAndSendReferWalletMessage(input: {
    address: string;
    referralCode: string;
  }) {
    const signature = await this.signReferralMessage(input);
    try {
      return (ZerionAPI as typeof ZerionAPI & ReferralApi).referWallet({
        ...input,
        signature,
      });
    } catch (error) {
      emitter.emit('globalError', {
        name: 'network_error',
        message: getError(error).message,
      });
      throw error;
    }
  }

  async applyReferralCodeToAllWallets(input: {
    referralCode: string;
    eligibleAddresses: string[];
  }) {
    invariant(this.getWallet, "Options aren't expected to become null");
    const response = await (ZerionAPI as typeof ZerionAPI & ReferralApi).checkReferral({
      referralCode: input.referralCode,
    });
    const groups = await this.getWallet().uiGetWalletGroups({
      context: INTERNAL_SYMBOL_CONTEXT,
    });
    const eligible = new Set(input.eligibleAddresses.map(normalizeAddress));
    const addresses = getReferralSignerAddresses(groups).filter((address) =>
      eligible.has(normalizeAddress(address)),
    );
    await Promise.allSettled(
      addresses.map((address) =>
        this.signAndSendReferWalletMessage({ address, referralCode: input.referralCode }),
      ),
    );
    await saveReferrerData(response.data);
    return response.data;
  }

  async applyReferralCodeToWallet(input: { walletContainer: WalletContainer }) {
    const referrer = await readSavedReferrerData();
    if (!isSignerContainer(input.walletContainer) || !referrer?.referralCode) return;
    await Promise.allSettled(
      input.walletContainer.wallets.map(({ address }) =>
        this.signAndSendReferWalletMessage({
          address,
          referralCode: referrer.referralCode,
        }),
      ),
    );
  }
}

export const referralProgramService = new ReferralProgramService();
