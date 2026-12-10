import React, { useEffect, useRef } from 'react';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
export function ShuffleText({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let tick = 0;
    const timer = setInterval(() => {
      tick += 1;
      element.textContent = text.split('').map((character, index) => index < tick / 2 ? character : alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
      if (tick >= text.length * 2) clearInterval(timer);
    }, 50);
    return () => clearInterval(timer);
  }, [text]);
  return <span ref={ref}>{text}</span>;
}
