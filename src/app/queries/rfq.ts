import { nodeRfqExecutions, nodeRfqMakerPolicy } from "@/lib/commands";
import { queryKeys } from "./queryKeys";
import { mergeNodeOptions } from "./internal";
import { RfqExecutionDto, RfqMakerPolicyResponse } from "@/lib/sdk/generated-types";
import { useQuery, UseQueryOptions } from "@tanstack/react-query";

type NodeOptions<T> = Omit<UseQueryOptions<T>, "queryKey" | "queryFn"> & {
  enabled?: boolean;
};

// Order list
export function useNodeRfqExecutionsQuery(
  nodeId: string | null | undefined,
  options?: NodeOptions<RfqExecutionDto[]>,
) {
  return useQuery({
    queryKey: queryKeys.nodeRfqExecutions(nodeId!),
    queryFn: () => nodeRfqExecutions(nodeId!),
    ...mergeNodeOptions(nodeId, options),
  });
}

export function useNodeRfqMakerPolicyQuery(
  nodeId: string | null | undefined,
  options?: NodeOptions<RfqMakerPolicyResponse>,
) {
  return useQuery({
    queryKey: queryKeys.nodeRfqMakerPolicy(nodeId!),
    queryFn: () => nodeRfqMakerPolicy(nodeId!),
    ...mergeNodeOptions(nodeId, options),
  });
}