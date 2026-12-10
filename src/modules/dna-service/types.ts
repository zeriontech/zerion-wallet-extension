export type DnaActionPayload =
  | {
      registerWallet: {
        imported: boolean;
        platform: 'extension';
        version: string;
      };
    }
  | {
      signTx: {
        network: string;
        platform: 'extension';
        txHash: string;
        version: string;
      };
    }
  | { gm: object }
  | {
      claimPerk: {
        extensionBackground: {
          tokenId: string;
          backgroundId: number;
          signature: string;
        };
      };
    };

export interface DnaAction {
  address: string;
  id: string;
  payload: DnaActionPayload;
}
