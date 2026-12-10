import { Store } from 'src/shared/store/store';
import { DEFAULT_DEV_MENU_STATE, type DevMenuState, type PriceImpactOverride, type SimulationWarningOverride, type SimulationStatusOverride, type SimulationOutputDiscrepancy, type DisclaimerOverride, type ReadonlyWallOverride, type ConfidentialPermitsOverride } from './store-types';
import { retrieve, save } from './persistence';
export const devMenuStore = new Store<DevMenuState>({ ...DEFAULT_DEV_MENU_STATE, ...(retrieve() ?? {}) });
devMenuStore.on('change', save);
const set = <K extends keyof DevMenuState>(key: K, value: DevMenuState[K]) => devMenuStore.setState((state) => ({ ...state, [key]: value }));
export const setPriceImpactOverride = (value: PriceImpactOverride) => set('priceImpactOverride', value);
export const setSimulationWarningOverride = (value: SimulationWarningOverride) => set('simulationWarningOverride', value);
export const setSimulationStatusOverride = (value: SimulationStatusOverride) => set('simulationStatusOverride', value);
export const setSimulationOutputDiscrepancy = (value: SimulationOutputDiscrepancy) => set('simulationOutputDiscrepancy', value);
export const setUSDisclaimerOverride = (value: DisclaimerOverride) => set('usDisclaimerOverride', value);
export const setUKDisclaimerOverride = (value: DisclaimerOverride) => set('ukDisclaimerOverride', value);
export const setReadonlyWallOverride = (value: ReadonlyWallOverride) => set('readonlyWallOverride', value);
export const setConfidentialPermitsOverride = (value: ConfidentialPermitsOverride) => set('confidentialPermitsOverride', value);
export function hasAnyOverride(state: DevMenuState): boolean {
  return (Object.keys(DEFAULT_DEV_MENU_STATE) as Array<keyof DevMenuState>).some((key) => state[key] !== 'off');
}
