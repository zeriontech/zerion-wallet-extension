import { PersistentStore } from '../../modules/persistent-store';
type SearchStoreState = { version: 1; searchHistory: string[] };
class SearchStore extends PersistentStore<SearchStoreState> {
  static initialState: SearchStoreState = { version: 1, searchHistory: [] };
  addRecentSearch(id: string) { this.setState((state) => ({ ...state, searchHistory: [id, ...state.searchHistory.filter((item) => item !== id)].slice(0,10) })); }
  removeRecentSearch(id: string) { this.setState((state) => ({ ...state, searchHistory: state.searchHistory.filter((item) => item !== id) })); }
  clearSearchHistory() { this.setState((state) => ({ ...state, searchHistory: [] })); }
  getSearchHistory() { return this.getState().searchHistory; }
}
export const searchStore = new SearchStore(SearchStore.initialState, 'search-store');
