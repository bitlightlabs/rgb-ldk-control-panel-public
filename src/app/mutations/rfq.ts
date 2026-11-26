import { useMutation, UseMutationOptions } from "@tanstack/react-query";
import { nodeRfqBuyConfirm, nodeRfqBuyInvoice, nodeRfqBuyPrepare, nodeRfqBuyQuote, nodeRfqSellConfirm, nodeRfqSellContext, nodeRfqSellExecute, nodeRfqSellPrepare, nodeRfqSellQuote } from "../../lib/commands";

export function useNodeRfqBuyPrepareMutation(
  options?: Omit<
    UseMutationOptions<
      any,
      Error,
      {nodeId: string, request: any}
    >,
    "mutationFn"
  >,
) {
  return useMutation({
    mutationFn: ({ nodeId, request }) =>
      nodeRfqBuyPrepare(nodeId, request),
    ...options,
  });
}

export function useNodeRfqBuyQuoteMutation(
  options?: Omit<
    UseMutationOptions<
      any,
      Error,
      {nodeId: string, executionId: string}
    >,
    "mutationFn"
  >,
) {
  return useMutation({
    mutationFn: ({ nodeId, executionId }) =>
      nodeRfqBuyQuote(nodeId, executionId),
    ...options,
  });
}

export function useNodeRfqBuyConfirmMutation(
  options?: Omit<
    UseMutationOptions<
      any,
      Error,
      {nodeId: string, executionId: string}
    >,
    "mutationFn"
  >,
) {
  return useMutation({
    mutationFn: ({ nodeId, executionId }) =>
      nodeRfqBuyConfirm(nodeId, executionId),
    ...options,
  });
}

export function useNodeRfqBuyInvoiceMutation(
  options?: Omit<
    UseMutationOptions<
      any,
      Error,
      {nodeId: string, executionId: string}
    >,
    "mutationFn"
  >,
) {
  return useMutation({
    mutationFn: ({ nodeId, executionId }) =>
      nodeRfqBuyInvoice(nodeId, executionId),
    ...options,
  });
}

export function useNodeRfqSellPrepareMutation(
  options?: Omit<
    UseMutationOptions<
      any,
      Error,
      {nodeId: string, request: any}
    >,
    "mutationFn"
  >,
) {
  return useMutation({
    mutationFn: ({ nodeId, request }) =>
      nodeRfqSellPrepare(nodeId, request),
    ...options,
  });
}

export function useNodeRfqSellQuoteMutation(
  options?: Omit<
    UseMutationOptions<
      any,
      Error,
      {nodeId: string, executionId: string}
    >,
    "mutationFn"
  >,
) {
  return useMutation({
    mutationFn: ({ nodeId, executionId }) =>
      nodeRfqSellQuote(nodeId, executionId),
    ...options,
  });
}

export function useNodeRfqSellConfirmMutation(
  options?: Omit<
    UseMutationOptions<
      any,
      Error,
      {nodeId: string, executionId: string}
    >,
    "mutationFn"
  >,
) {
  return useMutation({
    mutationFn: ({ nodeId, executionId }) =>
      nodeRfqSellConfirm(nodeId, executionId),
    ...options,
  });
}

export function useNodeRfqSellContextMutation(
  options?: Omit<
    UseMutationOptions<
      any,
      Error,
      {nodeId: string, executionId: string}
    >,
    "mutationFn"
  >,
) {
  return useMutation({
    mutationFn: ({ nodeId, executionId }) =>
      nodeRfqSellContext(nodeId, executionId),
    ...options,
  });
}

export function useNodeRfqSellExecuteMutation(
  options?: Omit<
    UseMutationOptions<
      any,
      Error,
      {nodeId: string, executionId: string}
    >,
    "mutationFn"
  >,
) {
  return useMutation({
    mutationFn: ({ nodeId, executionId }) =>
      nodeRfqSellExecute(nodeId, executionId),
    ...options,
  });
}