import type { AddressPosition } from 'src/defi-sdk.types';

export type EmptyAddressPosition = Pick<AddressPosition, 'asset' | 'quantity' | 'chain' | 'id'>;
