import React from 'react';
import { NetworkIcon } from '../NetworkIcon';
export function NetworkRow({ value, name, iconUrl, selected, onSelect, pinned = false }: any) { return <button type="button" aria-pressed={selected} onClick={() => onSelect(value)}><NetworkIcon size={24} src={iconUrl} name={name} /><span>{name}</span>{pinned ? <span aria-label="Pinned">⌖</span> : null}</button>; }
