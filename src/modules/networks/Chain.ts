export class Chain {
  constructor(public value: string) {}
  toString() { return this.value; }
}

const chains = new Map<string, Chain>();
export const createChain = (value: string) => {
  let chain = chains.get(value);
  if (!chain) chains.set(value, (chain = new Chain(value)));
  return chain;
};
