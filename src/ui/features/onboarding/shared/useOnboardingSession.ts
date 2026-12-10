import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { getCurrentUser } from 'src/shared/getCurrentUser';
import { emitter } from 'src/ui/shared/events';
export function useOnboardingSession({
  navigateOnExistingUser,
}: {
  navigateOnExistingUser: 'session-expired' | 'success';
}) {
  const navigate = useNavigate();
  const { data: user, isLoading } = useQuery({
    queryKey: ['getCurrentUser'],
    queryFn: async () => (await getCurrentUser()) || null,
    suspense: false,
    refetchOnWindowFocus: false,
  });
  useEffect(() => {
    if (!user) return;
    if (navigateOnExistingUser === 'session-expired')
      navigate('/onboarding/session-expired', { replace: true });
    else {
      navigate('/onboarding/success');
      emitter.emit('reloadExtension');
    }
  }, [user, navigate, navigateOnExistingUser]);
  return { sessionDataIsLoading: isLoading };
}
