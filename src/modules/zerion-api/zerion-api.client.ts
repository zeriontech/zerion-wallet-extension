import { ZerionApiBare, type ZerionApiContext } from './zerion-api-bare';
import { searchQuery } from './requests/search-query';

const context: ZerionApiContext = {
  getAddressProviderHeader: async () => '',
  getKyOptions: () => ({}),
};

export const ZerionAPI = Object.assign(context, ZerionApiBare, { searchQuery });
