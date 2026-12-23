import { buildSetReferrerAction } from '../actions/buildSetReferrerAction';
import { buildL1ActionTypedData } from '../signature/buildL1ActionTypedData';
import { getVerifiedSignatureSummary } from './verifyL1ActionClaim';

const NONCE = 1_800_000_000_000;
const action = buildSetReferrerAction({ code: 'ZERIONAPP' });

describe('getVerifiedSignatureSummary', () => {
  test('names the action when it hashes to what is being signed', async () => {
    const typedData = await buildL1ActionTypedData({ action, nonce: NONCE });
    const summary = await getVerifiedSignatureSummary(
      typedData,
      JSON.stringify({ action, nonce: NONCE }),
    );
    expect(summary).toMatchObject({ kind: 'setReferrer', code: 'ZERIONAPP' });
  });

  test.each([
    ['another code', JSON.stringify({ action: { ...action, code: 'OTHER' }, nonce: NONCE })],
    ['another nonce', JSON.stringify({ action, nonce: NONCE + 1 })],
    ['another action', JSON.stringify({ action: { type: 'order' }, nonce: NONCE })],
    ['no JSON', '{'],
    ['nothing', null],
  ])('keeps the opaque summary for a claim with %s', async (_, claim) => {
    const typedData = await buildL1ActionTypedData({ action, nonce: NONCE });
    const summary = await getVerifiedSignatureSummary(typedData, claim);
    expect(summary?.kind).toBe('l1Action');
    expect(summary?.code).toBeUndefined();
  });
});
