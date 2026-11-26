import { nodeRfqExecution } from "@/lib/commands";
import { UseQueryOptions } from "node_modules/@tanstack/react-query/build/modern/types";
import { useQuery } from "node_modules/@tanstack/react-query/build/modern/useQuery";
import { queryKeys } from "./queryKeys";
import { mergeNodeOptions } from "./internal";

type NodeOptions<T> = Omit<UseQueryOptions<T>, "queryKey" | "queryFn"> & {
  enabled?: boolean;
};
