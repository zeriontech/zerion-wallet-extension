import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BackButton } from '../BackButton';
export function NavigationBackButton() { const navigate = useNavigate(); return <BackButton onClick={() => navigate(-1)} />; }
