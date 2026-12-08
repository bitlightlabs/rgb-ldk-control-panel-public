import { useMutation, UseMutationOptions } from "@tanstack/react-query";
import { nodeRfqBuyConfirm, nodeRfqBuyInvoice, nodeRfqBuyPrepare, nodeRfqBuyQuote, nodeRfqExecutionCancel, nodeRfqMakerPolicyUpdate, nodeRfqSellConfirm, nodeRfqSellContext, nodeRfqSellExecute, nodeRfqSellPrepare, nodeRfqSellQuote } from "../../lib/commands";
import { RfqBuyInvoiceDto, RfqBuyPreparationDto, RfqExecutionDto, RfqMakerPolicyResponse, RfqPrepareBuyRequest, RfqSellPaymentContextDto, RfqSellPreparationDto, RfqSellPrepareRequest, RfqSetMakerPolicyRequest } from "@/lib/sdk/generated-types";

export function useNodeRfqBuyPrepareMutation(
  options?: Omit<
    UseMutationOptions<
      RfqBuyPreparationDto,
      Error,
      {nodeId: string, request: RfqPrepareBuyRequest}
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
      RfqExecutionDto,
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
      RfqExecutionDto,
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
      RfqBuyInvoiceDto,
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
      RfqSellPreparationDto,
      Error,
      {nodeId: string, request: RfqSellPrepareRequest}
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
      RfqExecutionDto,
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
      RfqExecutionDto,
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
      RfqSellPaymentContextDto,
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
      RfqExecutionDto,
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

export function useNodeRfqMakerPolicyUpdateMutation(
  options?: Omit<
    UseMutationOptions<
      RfqMakerPolicyResponse,
      Error,
      {nodeId: string, request: RfqSetMakerPolicyRequest}
    >,
    "mutationFn"
  >,
) {
  return useMutation({
    mutationFn: ({ nodeId, request }) =>
      nodeRfqMakerPolicyUpdate(nodeId, request),
    ...options,
  });
}

export function useNodeRfqExecutionCancelMutation(
  options?: Omit<
    UseMutationOptions<
      RfqExecutionDto,
      Error,
      {nodeId: string, executionId: string}
    >,
    "mutationFn"
  >,
) {
  return useMutation({
    mutationFn: ({ nodeId, executionId }) =>
      nodeRfqExecutionCancel(nodeId, executionId),
    ...options,
  });
}