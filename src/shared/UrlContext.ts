import { UrlContextParam, type AppMode, type WindowLayout, type WindowType } from './types/UrlContext';

const params = new URL(window.location.href).searchParams;
const sidepanel = window.location.pathname.startsWith('/sidepanel') && params.get(UrlContextParam.windowType) !== 'tab';
export const urlContext = {
  appMode: (params.get(UrlContextParam.appMode) as AppMode) || 'wallet',
  windowType: sidepanel ? 'sidepanel' : ((params.get(UrlContextParam.windowType) as WindowType) || 'popup'),
  windowLayout: (params.get(UrlContextParam.windowLayout) as WindowLayout) || 'column',
};
