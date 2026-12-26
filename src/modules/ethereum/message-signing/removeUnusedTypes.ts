import { omit } from 'src/shared/omit';
import type { TypedData } from './TypedData';

const ESCAPE_ARRAY_SYMBOLS_PATTERN = /^([^\x5b]*)(\x5b|$)/;

// based on https://github.com/ethers-io/ethers.js/blob/13593809bd61ef24c01d79de82563540d77098db/src.ts/hash/typed-data.ts#L210
export function removeUnusedTypes(
  types: TypedData['types'],
  primaryType: TypedData['primaryType'],
): TypedData['types'] {
  const parents = new Map<string, string[]>(Object.keys(types).map((key) => [key, []]));
  for (const name in types) {
    for (const field of types[name]) {
      const baseType = field.type.match(ESCAPE_ARRAY_SYMBOLS_PATTERN)?.[1] || null;
      if (baseType) {
        parents.get(baseType)?.push(name);
      }
    }
  }
  const unusedTypes = Array.from(parents.keys()).filter(
    (type) => parents.get(type)?.length === 0 && type !== primaryType,
  );
  return omit(types, unusedTypes);
}
