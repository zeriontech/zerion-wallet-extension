import { useQuery } from '@tanstack/react-query';
import { isApplePaySupported } from './applePay';

export const useApplePaySupported = () => useQuery({ queryKey: ['isApplePaySupported'], queryFn: isApplePaySupported, staleTime: Infinity });
