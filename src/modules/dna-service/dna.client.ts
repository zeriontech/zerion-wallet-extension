import { dnaServicePort } from 'src/ui/shared/channels';

export function initDnaApi() {
  void dnaServicePort.request('tryRegisterAction');
}

export async function updateAddressDnaInfo(address: string) {
  await dnaServicePort.request('gm', { address });
}
