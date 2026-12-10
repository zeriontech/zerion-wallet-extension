import { useEffect } from 'react';

export interface InputAsset { inputChain?: string; inputFungibleId?: string }

export function getInputDefaultsToPin(current: InputAsset, defaults: InputAsset): InputAsset | null {
  const result: InputAsset = {};
  if (current.inputChain == null && defaults.inputChain != null) result.inputChain = defaults.inputChain;
  if (current.inputFungibleId == null && defaults.inputFungibleId != null) result.inputFungibleId = defaults.inputFungibleId;
  return Object.keys(result).length ? result : null;
}

export function usePinDefaultInput<State extends InputAsset>({ userFormState, defaultFormState, setUserFormState }: {
  userFormState: Partial<State>;
  defaultFormState: InputAsset;
  setUserFormState: (update: (state: Partial<State>) => Partial<State>) => void;
}) {
  const { inputChain, inputFungibleId } = userFormState;
  const { inputChain: defaultChain, inputFungibleId: defaultFungible } = defaultFormState;
  useEffect(() => {
    const values = getInputDefaultsToPin(
      { inputChain, inputFungibleId },
      { inputChain: defaultChain, inputFungibleId: defaultFungible },
    );
    if (values) setUserFormState((old) => ({ ...old, ...values }));
  }, [inputChain, inputFungibleId, defaultChain, defaultFungible, setUserFormState]);
}
