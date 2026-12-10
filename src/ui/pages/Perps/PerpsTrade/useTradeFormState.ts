import { useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

export type TradeMode = 'open' | 'add' | 'close';
export type TradeSide = 'long' | 'short';
export interface TradeFormState {
  mode: TradeMode | null;
  side: TradeSide | null;
  inputAmount: string;
  leverage: number | null;
  takeProfitPrice: string;
  stopLossPrice: string;
}

const keys = [
  'mode',
  'side',
  'inputAmount',
  'leverage',
  'takeProfitPrice',
  'stopLossPrice',
] as const;

export function useTradeFormState() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const state = useMemo<TradeFormState>(() => {
    const mode = params.get('mode');
    const side = params.get('side');
    const leverage = Number(params.get('leverage'));
    return {
      mode: mode === 'open' || mode === 'add' || mode === 'close' ? mode : null,
      side: side === 'long' || side === 'short' ? side : null,
      inputAmount: params.get('inputAmount') ?? '',
      leverage: Number.isFinite(leverage) && leverage > 0 ? leverage : null,
      takeProfitPrice: params.get('takeProfitPrice') ?? '',
      stopLossPrice: params.get('stopLossPrice') ?? '',
    };
  }, [params]);
  const apply = useCallback(
    (patch: Partial<TradeFormState>, replace = true) => {
      const next = new URLSearchParams(params);
      for (const key of keys)
        if (key in patch) {
          const value = patch[key];
          if (value == null || value === '') next.delete(key);
          else next.set(key, String(value));
        }
      navigate({ search: next.toString() }, { replace });
    },
    [navigate, params],
  );
  const updateState = useCallback(
    (patch: Partial<TradeFormState>, options?: { replace?: boolean }) =>
      apply(patch, options?.replace),
    [apply],
  );
  const clearForm = useCallback(
    (options?: { replace?: boolean }) => {
      const next = new URLSearchParams(params);
      keys.forEach((key) => next.delete(key));
      navigate({ search: next.toString() }, { replace: options?.replace ?? true });
    },
    [navigate, params],
  );
  return { state, updateState, clearForm };
}
