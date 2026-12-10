import { ethers } from 'ethers';
export function toUtf8String(value: ethers.BytesLike) { try { return ethers.toUtf8String(value); } catch (error) { if (typeof value === 'string') return value; throw error; } }
