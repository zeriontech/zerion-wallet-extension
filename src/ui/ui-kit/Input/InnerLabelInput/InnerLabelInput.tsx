import React, { useId } from 'react';
import { UnstyledInput } from '../../UnstyledInput';
import { InputDecorator } from '../InputDecorator';
export const InnerLabelInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { label: React.ReactNode; labelTextKind?: string; inputTextKind?: string }>(({ label, labelTextKind, inputTextKind, style, className, ...props }, ref) => { const id = useId(); return <InputDecorator label={label} labelTextKind={labelTextKind} inputTextKind={inputTextKind} htmlFor={id} style={style} className={className} input={<UnstyledInput {...props} id={id} ref={ref} style={{ width: '100%' }} />} />; });
