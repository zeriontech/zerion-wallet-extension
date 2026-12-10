export interface EIP1559Base { baseFee: number; maxFee: number; priorityFee: number }
interface OptimisticGasPrice { underlying: { classic: number | null; eip1559: EIP1559Base | null }; fixedOverhead: number; dynamicOverhead: number }
export interface SpeedGasPrice { classic: number | null; eip1559: EIP1559Base | null; optimistic: OptimisticGasPrice | null; eta: number | null; block?: number | null; source?: string | null }
export interface ChainGasPrice { average: SpeedGasPrice; fast: SpeedGasPrice; formulaVersion?: string | null }
