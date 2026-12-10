import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
export function useOptimisticMutation<Args, Res, QueryType = unknown>(mutationFn: (...args: Args[]) => Promise<Res>, { relatedQueryKey: queryKey, onMutate }: { relatedQueryKey: string[]; onMutate?: (info: { client: QueryClient; variables: Args }) => unknown }) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onMutate: async (variables) => { await client.cancelQueries({ queryKey }); const previous = client.getQueryData<QueryType>(queryKey); onMutate?.({ client, variables }); return { previous }; }, onError: (_error, _args, context) => client.setQueryData(queryKey, context?.previous), onSettled: () => client.invalidateQueries({ queryKey }) });
}
