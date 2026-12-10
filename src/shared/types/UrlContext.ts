export type AppMode = 'onboarding' | 'wallet';
export type WindowLayout = 'column' | 'page';
export type WindowType = 'popup' | 'tab' | 'dialog' | 'sidepanel';
export enum UrlContextParam { appMode = 'appMode', windowType = 'windowType', windowLayout = 'windowLayout' }
export interface UrlContext { appMode: AppMode; windowType: WindowType; windowLayout: WindowLayout }
