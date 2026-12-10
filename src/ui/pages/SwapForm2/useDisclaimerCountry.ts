import { useDetectedCountry } from 'src/modules/zerion-api/hooks/useDetectedCountry';
export function useUSDetection() { return { isUS: useDetectedCountry({ enabled: true }).data?.data.countryCode === 'US' }; }
export function useUKDetection() { return { isUK: useDetectedCountry({ enabled: true }).data?.data.countryCode === 'GB' }; }
