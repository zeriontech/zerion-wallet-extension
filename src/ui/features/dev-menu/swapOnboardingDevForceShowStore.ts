import { Store } from 'src/shared/store/store';
export const swapOnboardingDevForceShowStore = new Store(false);
export const devForceShowSwapOnboarding = () => swapOnboardingDevForceShowStore.setState(true);
export const clearSwapOnboardingDevForceShow = () => swapOnboardingDevForceShowStore.setState(false);
