import { postInfo } from '../postInfo';
import type { PerpCandle, PerpCandleSnapshotPayload } from './perp-candle-snapshot.types';
export const perpCandleSnapshot = (payload: PerpCandleSnapshotPayload) =>
  postInfo<PerpCandle[]>({
    type: 'candleSnapshot',
    req: {
      coin: payload.coin,
      interval: payload.interval,
      startTime: payload.startTime,
      endTime: payload.endTime,
    },
  });
