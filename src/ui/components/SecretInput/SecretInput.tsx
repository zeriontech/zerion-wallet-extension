import React, { useEffect, useId, useState } from 'react';
import InvisibleIcon from 'jsx:src/ui/assets/invisible.svg';
import VisibleIcon from 'jsx:src/ui/assets/visible.svg';
import { clipboardWarning } from 'src/ui/pages/Backup/clipboardWarning';
import { Button } from 'src/ui/ui-kit/Button';
import { HStack } from 'src/ui/ui-kit/HStack';
import { Input } from 'src/ui/ui-kit/Input';
import { Surface } from 'src/ui/ui-kit/Surface';
import { UIText } from 'src/ui/ui-kit/UIText';
import { VStack } from 'src/ui/ui-kit/VStack';
export const SecretInput = React.forwardRef<HTMLInputElement, {
  label: React.ReactNode | null;
  hint: React.ReactNode | null;
  showRevealElement: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>>(({ label, hint, showRevealElement, onChange, id: suppliedId, ...props }, ref) => {
  const [value, setValue] = useState('');
  const [revealedBefore, setRevealedBefore] = useState(false);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => { if (!value) setRevealed(false); }, [value]);
  const generatedId = useId();
  const id = suppliedId || generatedId;
  const warning = clipboardWarning.isWarningMessage(value);
  return <VStack gap={24}><VStack gap={4}>{label ? <label htmlFor={id}>{label}</label> : null}<HStack gap={4} style={{ gridTemplateColumns: '1fr min-content' }}>{showRevealElement ? <Button type="button" kind="ghost" size={48} title="Reveal input" onClick={() => { setRevealedBefore(true); setRevealed((state) => !state); }} style={{ order: 1 }}>{revealed ? <VisibleIcon style={{ display: 'block', color: 'var(--neutral-500)' }} /> : <InvisibleIcon style={{ display: 'block', color: 'var(--neutral-500)' }} />}</Button> : null}<Input id={id} ref={ref} name="seedOrPrivateKey" required={true} onChange={(event) => { setValue(event.target.value); onChange?.(event); }} type={warning ? 'text' : 'password'} placeholder="Recovery phrase or a private key" {...props} /></HStack>{warning ? <UIText kind="caption/regular" color="var(--notice-500)">We cleared your clipboard after you copied the recovery phrase. If you saved it somewhere, you can copy and paste it here now.</UIText> : null}{hint}</VStack>{revealedBefore && value ? <Surface padding={12} style={{ backgroundColor: 'var(--neutral-200)' }}><UIText kind="body/regular" style={{ filter: revealed ? undefined : 'blur(5px)', transition: 'filter 200ms', userSelect: 'none', wordBreak: 'break-word' }}>{value}</UIText></Surface> : null}</VStack>;
});
