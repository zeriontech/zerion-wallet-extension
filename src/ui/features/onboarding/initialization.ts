import { getCurrentUser } from 'src/shared/getCurrentUser';
import { openOnboarding } from 'src/shared/openOnboarding';
import { OnboardingInterrupt } from './errors';

export async function maybeOpenOnboarding() {
  const hasUser = Boolean(await getCurrentUser());
  if (!document.location.hash.startsWith('#/onboarding') && !hasUser) {
    openOnboarding();
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });
    window.close();
    throw new OnboardingInterrupt();
  }
}
