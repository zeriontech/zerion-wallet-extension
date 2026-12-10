import { useCallback, useEffect, useRef, useState } from 'react';
import { copy } from 'src/modules/copy-to-clipboard';
export const useCopyToClipboard = ({ text, onSuccess = () => undefined }: { text?: string; onSuccess?: () => void }) => {
  const value = useRef(text); value.current = text;
  const callback = useRef(onSuccess); callback.current = onSuccess;
  const [isSuccess, setSuccess] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const handleCopy = useCallback(() => { if (!value.current) return; copy(value.current); setSuccess(true); callback.current(); clearTimeout(timer.current); timer.current = setTimeout(() => setSuccess(false), 1000); }, []);
  return { handleCopy, isSuccess };
};
