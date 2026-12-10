export const PERPS_SCREEN = { markets: 'Markets', position: 'Position', trade: 'Trade' } as const;
export const PERPS_BUTTON = { deposit: 'Deposit', withdraw: 'Withdraw', trade: 'Trade' } as const;
export interface PerpsScreenViewedParams { screen: string; [key: string]: unknown }
export interface PerpsButtonPressedParams { button: string; [key: string]: unknown }
export interface PerpsPositionActionParams { action: string; [key: string]: unknown }
export type PerpsPositionActionFormParams = Omit<PerpsPositionActionParams, 'action'>;
