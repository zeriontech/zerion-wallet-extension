import { Store } from 'src/shared/store/store';

export const offsetValues = new Store({ stickyOffset: 52 });
type State = ReturnType<typeof offsetValues.getState>;

export function getStickyOffset(state: State) {
  return state.stickyOffset;
}

export const TABS_OFFSET_METER_ID = 'overview-tabs-offset-meter';
export const TAB_SELECTOR_HEIGHT = 32;
export const TAB_TOP_PADDING = 16;
const TAB_BOTTOM_PADDING = 24;

export function getTabScrollContentHeight(state: State) {
  return getStickyOffset(state) + TAB_SELECTOR_HEIGHT;
}

export function getMinTabContentHeight(state: State) {
  return `calc(100vh - ${getTabScrollContentHeight(state)}px)`;
}

export function getGrownTabMaxHeight(state: State) {
  return `calc(100vh - ${getTabScrollContentHeight(state) + TAB_BOTTOM_PADDING + TAB_TOP_PADDING}px)`;
}

export function getCurrentTabsOffset(state: State) {
  return (document.getElementById(TABS_OFFSET_METER_ID)?.offsetTop || 0) - getStickyOffset(state);
}
