import { useState } from 'react';
import { useClearinghouseStates } from 'src/modules/hyperliquid/hooks/useClearinghouseStates';
import { useReferral } from 'src/modules/hyperliquid/hooks/useReferral';
import { hasTradedOnHyperliquid } from 'src/modules/hyperliquid/prompts/pickPrompt';
import { usePreferences } from 'src/ui/features/preferences/usePreferences';

/**
 * The explainer opens by itself once, and only for wallets that have never
 * traded on Hyperliquid. It waits for that answer instead of flashing open; if
 * the requests fail, the wallet counts as new.
 */
export function usePerpsOnboarding({ address }: { address: string }) {
  const { preferences, setPreferences } = usePreferences();
  /** What the user last did with it on this page; saving the preference takes a moment */
  const [userChoice, setUserChoice] = useState<'open' | 'dismissed' | null>(null);
  const isDismissed = preferences?.perpsOnboardingDismissed === true;
  const mayOpenByItself = preferences != null && !isDismissed && userChoice === null;

  const { data: referral, isLoading: referralLoading } = useReferral(
    { address },
    { enabled: mayOpenByItself },
  );
  const { allPositions, isLoading: positionsLoading } = useClearinghouseStates(
    { address },
    { enabled: mayOpenByItself },
  );
  const isNewToPerps =
    !referralLoading &&
    !positionsLoading &&
    !hasTradedOnHyperliquid({ referral, positionsCount: allPositions.length });

  return {
    open: userChoice === 'open' || (mayOpenByItself && Boolean(address) && isNewToPerps),
    openOnboarding: () => setUserChoice('open'),
    dismissOnboarding: () => {
      setUserChoice('dismissed');
      if (!isDismissed) {
        setPreferences({ perpsOnboardingDismissed: true });
      }
    },
  };
}
