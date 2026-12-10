import { urlContext } from 'src/shared/UrlContext';
import { openHref } from './openUrl';
export function openHrefInTabIfSidepanel(event: React.MouseEvent) {
  if (urlContext.windowType === 'sidepanel') openHref(event);
}
