import BigNumber from 'bignumber.js';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { Fungible } from 'src/modules/zerion-api/types/Fungible';
import type { TypedDataDocument } from 'src/shared/types/Quote';

export interface ExpectedIntentSigning { chainId: number | null; sellToken: string | null; maxSellAmount: BigNumber | null; nowSeconds: number }
export interface IntentTypedDataProblem { message: string; expired: boolean }
type Message = Record<string, unknown>;
type Finding = string | { expired: string } | null;
const nativeAddresses = new Set(['0x0000000000000000000000000000000000000000', '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee']);
const domainTypes: Record<string, string> = { name: 'string', version: 'string', chainId: 'uint256', verifyingContract: 'address', salt: 'bytes32' };

function amount(value: unknown): BigNumber | null {
  if (typeof value === 'number') return Number.isSafeInteger(value) && value >= 0 ? new BigNumber(value) : null;
  return typeof value === 'string' && /^\d+$/.test(value) ? new BigNumber(value) : null;
}
function object(value: unknown): Message | null { return value != null && typeof value === 'object' && !Array.isArray(value) ? value as Message : null; }
function address(value: unknown) {
  if (typeof value !== 'string' || !/^0x[\da-f]{40}$/i.test(value)) return null;
  const normalized = value.toLowerCase();
  return nativeAddresses.has(normalized) ? 'native' : normalized;
}
function token(label: string, value: unknown, expected: ExpectedIntentSigning): Finding {
  return address(value) === expected.sellToken ? null : `${label} ${String(value)} is not the sell token ${expected.sellToken ?? 'unknown'}`;
}
function maximum(label: string, value: BigNumber | null, expected: ExpectedIntentSigning): Finding {
  return value && expected.maxSellAmount && value.lte(expected.maxSellAmount) ? null
    : `${label} ${value?.toFixed() ?? 'invalid'} exceeds the quoted input ${expected.maxSellAmount?.toFixed() ?? 'unknown'}`;
}
function deadline(label: string, value: unknown, expected: ExpectedIntentSigning): Finding {
  const parsed = amount(value);
  if (!parsed) return `${label} ${String(value)} is not a valid deadline`;
  const message = `${label} ${parsed.toFixed()} is not in the future (now ${expected.nowSeconds})`;
  return parsed.gt(expected.nowSeconds) ? null : { expired: message };
}

export function buildExpectedIntentSigning({ inputAmount, inputNetwork, inputFungible, nowSeconds }: {
  inputAmount: string; inputNetwork: NetworkInfo; inputFungible: Fungible; nowSeconds: number;
}): ExpectedIntentSigning {
  const implementation = inputFungible.implementations?.[inputNetwork.id] ?? null;
  const parsed = /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(inputAmount) ? new BigNumber(inputAmount) : null;
  return { chainId: inputNetwork.specification.eip155?.chainId ?? null,
    sellToken: implementation ? implementation.address?.toLowerCase() ?? 'native' : null,
    maxSellAmount: implementation && parsed ? parsed.shiftedBy(implementation.decimals) : null, nowSeconds };
}

function inspect(document: TypedDataDocument, expected: ExpectedIntentSigning): Finding[] {
  const types = object(document.types);
  const primary = document.primaryType;
  if (!types || typeof primary !== 'string' || !Array.isArray(types[primary])) return [`primaryType ${String(primary)} is not declared in types`];
  let message: Message | null;
  try { message = object(typeof document.message === 'string' ? JSON.parse(document.message) : document.message); } catch { message = null; }
  if (!message) return ['message is not an object'];
  const domain = object(document.domain);
  if (!domain) return ['domain is not an object'];
  const extra = Object.keys(domain).filter((key) => !(key in domainTypes));
  if (extra.length) return [`domain has unsupported fields: ${extra.join(', ')}`];
  const declared = document.types?.EIP712Domain;
  if (declared) {
    const present = Object.keys(domainTypes).filter((key) => domain[key] != null && domain[key] !== '');
    const actual = Array.isArray(declared) ? declared.map((field) => `${field?.name} ${field?.type}`) : [];
    const wanted = present.map((key) => `${key} ${domainTypes[key]}`);
    if (actual.length !== wanted.length || wanted.some((entry) => !actual.includes(entry)))
      return [`EIP712Domain declares ${actual.join(', ') || 'nothing'} but the domain sets ${present.join(', ') || 'nothing'}`];
  }
  const findings: Finding[] = [];
  if (domain.chainId != null) {
    const raw = domain.chainId;
    const chain = typeof raw === 'number' && Number.isSafeInteger(raw) ? raw
      : typeof raw === 'string' && /^(?:\d+|0x[\da-f]+)$/i.test(raw) ? Number(raw) : null;
    if (chain !== expected.chainId) findings.push(`domain chainId ${String(raw)} is not the input chain ${expected.chainId ?? 'unknown'}`);
  }
  const fields = (types[primary] as Array<{ name?: string }>).map(({ name }) => name);
  const all = (...names: string[]) => names.every((name) => fields.includes(name));
  if (primary === 'Permit' && all('owner', 'spender', 'value', 'nonce', 'deadline')) {
    findings.push(token('Permit token', domain.verifyingContract, expected), deadline('Permit deadline', message.deadline, expected));
  } else if (primary === 'Permit' && all('holder', 'spender', 'nonce', 'expiry', 'allowed')) {
    findings.push(token('Permit token', domain.verifyingContract, expected), amount(message.expiry)?.isZero() ? null : deadline('Permit expiry', message.expiry, expected));
  } else if ((primary === 'PermitSingle' || primary === 'PermitBatch') && fields.includes('details')) {
    const details = Array.isArray(message.details) ? message.details.map(object) : [object(message.details)];
    if (!details.length) findings.push('Permit2 allowance covers no token');
    details.forEach((detail) => findings.push(token('Permit2 allowance token', detail?.token, expected), deadline('Permit2 allowance expiration', detail?.expiration, expected)));
    findings.push(deadline('Permit2 sigDeadline', message.sigDeadline, expected));
  } else if (new Set(['PermitTransferFrom', 'PermitWitnessTransferFrom', 'PermitBatchTransferFrom', 'PermitBatchWitnessTransferFrom']).has(primary) && fields.includes('permitted')) {
    const permitted = Array.isArray(message.permitted) ? message.permitted.map(object) : [object(message.permitted)];
    if (!permitted.length) findings.push('Permit2 permits no token');
    permitted.forEach((item) => findings.push(token('Permit2 token', item?.token, expected)));
    const amounts = permitted.map((item) => amount(item?.amount));
    findings.push(maximum('Permit2 amount', amounts.length && amounts.every(Boolean) ? BigNumber.sum(...amounts as BigNumber[]) : null, expected));
    findings.push(deadline('Permit2 deadline', message.deadline, expected));
  } else if (primary === 'ReceiveWithAuthorization' || primary === 'TransferWithAuthorization') {
    findings.push(token('Authorization token', domain.verifyingContract, expected), maximum('Authorization value', amount(message.value), expected), deadline('Authorization validBefore', message.validBefore, expected));
  } else if (primary === 'MetaTransaction' && fields.includes('functionSignature')) {
    const call = message.functionSignature;
    const approve = typeof call === 'string' && /^0x[\da-f]{136}$/i.test(call) && call.slice(0, 10).toLowerCase() === '0x095ea7b3';
    findings.push(approve ? null : `MetaTransaction calls ${typeof call === 'string' ? call.slice(0, 10) : 'nothing'}, not ERC-20 approve`, token('MetaTransaction token', domain.verifyingContract, expected));
  }
  return findings;
}

export function findIntentTypedDataProblems(document: TypedDataDocument, expected: ExpectedIntentSigning): IntentTypedDataProblem[] {
  return inspect(document, expected).filter((entry): entry is Exclude<Finding, null> => entry != null)
    .map((entry) => typeof entry === 'string' ? { message: entry, expired: false } : { message: entry.expired, expired: true });
}
