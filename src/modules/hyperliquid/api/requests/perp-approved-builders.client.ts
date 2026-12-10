import { postInfo } from '../postInfo';
export interface PerpApprovedBuildersPayload {
  address: string;
}
export async function perpApprovedBuilders(
  payload: PerpApprovedBuildersPayload,
): Promise<string[] | null> {
  const value = await postInfo<unknown>({ type: 'approvedBuilders', user: payload.address });
  return Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : null;
}
