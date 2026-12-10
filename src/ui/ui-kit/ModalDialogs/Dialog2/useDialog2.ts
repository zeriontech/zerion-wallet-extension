import { useCallback, useRef, useState } from 'react';
export function useDialog2() { const ref = useRef<HTMLDialogElement>(null); const [isOpen, setOpen] = useState(false); const open = useCallback(() => { ref.current?.showModal(); setOpen(true); }, []); const close = useCallback(() => { ref.current?.close(); setOpen(false); }, []); return { ref, isOpen, open, close }; }
