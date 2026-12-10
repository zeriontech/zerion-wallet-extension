import { MethodNotFound } from '../../shared/errors/errors';
import { getError } from '../../shared/errors/getError';
import { formatJsonRpcResultForPort } from '../../shared/formatJsonRpcResultForPort';
import { formatJsonRpcWalletError } from '../../shared/formatJsonRpcWalletError';
import { isClassProperty } from '../../shared/core/isClassProperty';
import type { PortContext } from './PortContext';

export function mapRPCMessageToController<T>(
  port: { postMessage(value: unknown): void },
  msg: unknown,
  controller: T,
  context: PortContext,
) {
  const request = msg as { id?: number; method?: string; params?: unknown; jsonrpc?: string };
  if (
    !request ||
    request.jsonrpc !== '2.0' ||
    typeof request.method !== 'string' ||
    typeof request.id !== 'number'
  )
    return;
  const method = request.method;
  if (!isClassProperty(controller, method) || typeof controller[method] !== 'function') {
    port.postMessage(
      formatJsonRpcWalletError(request.id, new MethodNotFound(`Method not found: ${method}`)),
    );
    return;
  }
  const callable = (controller as Record<string, unknown>)[method] as (args: unknown) => unknown;
  Promise.resolve(callable.call(controller, { params: request.params, context, id: request.id }))
    .then(
      (result) => formatJsonRpcResultForPort(request.id!, result),
      (error) => formatJsonRpcWalletError(request.id!, getError(error)),
    )
    .then((response) => port.postMessage(response));
}
