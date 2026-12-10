import BigNumber from 'bignumber.js';
import { ethers } from 'ethers';
export const UNLIMITED_APPROVAL_AMOUNT = new BigNumber(ethers.MaxUint256.toString());
