import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { emitter } from '../../events';
export function ProgrammaticNavigationHelper() { const navigate = useNavigate(); useEffect(() => emitter.on('navigationRequest', ({ pathname }: { pathname: string }) => navigate(pathname)), [navigate]); return null; }
