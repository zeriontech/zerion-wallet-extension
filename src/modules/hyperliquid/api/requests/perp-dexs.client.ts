import { postInfo } from '../postInfo'; import type { PerpDexsResponse } from './perp-dexs.types'; export const perpDexs = () => postInfo<PerpDexsResponse>({ type: 'perpDexs' });
