import { queryClient } from './requests/queryClient';
export function zeroizeAfterSubmission() { document.querySelectorAll('input[type=password]').forEach((input) => { if (input instanceof HTMLInputElement) input.value = ''; }); queryClient.getMutationCache().clear(); }
