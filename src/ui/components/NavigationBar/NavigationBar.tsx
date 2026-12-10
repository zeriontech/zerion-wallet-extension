import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BackButton } from '../BackButton';
export function NavigationBar({ title, home }: { title: string; home?: string }) { const navigate = useNavigate(); return <nav><BackButton onClick={() => home ? navigate(home) : navigate(-1)} /><strong>{title}</strong></nav>; }
