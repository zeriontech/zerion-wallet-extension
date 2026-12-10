export type AbstractionMode = 'disabled' | 'dexAbstraction' | 'unifiedAccount' | 'portfolioMargin'; export interface UserAbstractionPayload { address: string }
const modes: string[] = ['disabled', 'dexAbstraction', 'unifiedAccount', 'portfolioMargin'];
export const parseAbstractionMode = (value: unknown): AbstractionMode => typeof value === 'string' && modes.includes(value) ? value as AbstractionMode : 'disabled';
export const isUnifiedMode = (mode: AbstractionMode) => mode === 'unifiedAccount' || mode === 'portfolioMargin';
