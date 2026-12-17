import AssetAvatar from "@/app/components/AssetAvatar";
import { CopyTextInline } from "@/app/components/CopyText";
import { useNodeLspOrdersCancelMutation } from "@/app/mutations/lsp";
import { useNodeCurrentLspOrdersQuery } from "@/app/queries/lsp";
import { useContextStore } from "@/app/stores/contextStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { errorToText } from "@/lib/errorToText";
import { formatNumber } from "@/lib/number";
import { RgbContractDto } from "@/lib/sdk/generated-types";
import { LspOrderItem } from "@/lib/sdk/types";
import { formatAddress } from "@/lib/utils";
import { toast } from "sonner";

export function LSPS1Orders({contracts}: {contracts: RgbContractDto[]}) {
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  // const detail = async (orderId: string) => {
  //   if(!activeNodeId) return;
  //   const res = await nodeCurrentLspOrdersDetail(activeNodeId, orderId);
  //   console.log("order detail", res)
  // }

  const cancelOrderMutation = useNodeLspOrdersCancelMutation();

  const ordersQuery = useNodeCurrentLspOrdersQuery(activeNodeId, {
    enabled: !!activeNodeId
  });

  // const data = ordersQuery.data || [];
  const list = ordersQuery.data?.orders || [];

  const renderAsset = (rgb: LspOrderItem['rgb']) => {
    const find = contracts.find((c) => c.contract_id === rgb.asset_id);
    if(!find) return null;

    const precision = find.precision ?? 0;
    return (
      <div>
        <div >
          <AssetAvatar className="w-5 h-5" name={find.ticker ?? ''} />
        </div>
        <div className="mt-1 flex items-center gap-2">
          <span>{formatNumber(rgb.lsp_asset_balance, precision)}</span>
          <span>{find.ticker}</span>
        </div>
      </div>
    )
  }

  const cancelOrder = async (orderId: string) => {
    if(!activeNodeId) return;
    try {
      await cancelOrderMutation.mutateAsync({ nodeId: activeNodeId, orderId });
      ordersQuery.refetch();
      toast.success("Order cancelled successfully");
    } catch (error) {
      toast.error(errorToText(error))
    }
  }

  return (
    <>
      <Table style={{minWidth: 'max-content'}}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>TYPE</TableHead>
            <TableHead>STATUS</TableHead>
            <TableHead>BUYER</TableHead>
            <TableHead>CHANNEL CAPACITY</TableHead>
            <TableHead>CLIENT BALANCE</TableHead>
            <TableHead>LSP BALANCE</TableHead>
            <TableHead>ASSET</TableHead>
            <TableHead>ORDER TOTAL</TableHead>
            <TableHead>PAY ONCHAIN ADDRESS</TableHead>
            <TableHead>PAYMENT STATUS</TableHead>
            <TableHead>TIME</TableHead>
            <TableHead className="sticky right-0 z-50 bg-[#000]">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.map((v) => {
              return (
                <TableRow
                  key={v.order_id}
                  className="h-14 cursor-pointer"
                >
                  <TableCell>
                    {v.rgb ? 'BTC/RGB' : 'BTC'}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={v.order_state.toUpperCase() === 'COMPLETED' ? 'success' : 'secondary'}
                    >{v.order_state}</Badge>
                  </TableCell>
                  <TableCell>
                    {formatAddress(v.counterparty_node_id, 12)}
                  </TableCell>
                  <TableCell>
                    {BigInt(v.client_balance_sat) + BigInt(v.lsp_balance_sat)} sat
                  </TableCell>
                  <TableCell>
                    {v.client_balance_sat} sat
                  </TableCell>
                  <TableCell>
                    {v.lsp_balance_sat} sat
                  </TableCell>
                  <TableCell>
                    {
                      !v.rgb ? '-' : renderAsset(v.rgb)
                    }
                  </TableCell>
                  <TableCell>
                    {v.order_total_sat} sat
                  </TableCell>
                  <TableCell>
                    <CopyTextInline
                      text={v.onchain_address}
                    />
                  </TableCell>
                  <TableCell>
                    {v.payment_state}
                  </TableCell>
                  <TableCell>
                    {new Date(Number(v.created_at_unix_secs) * 1000).toLocaleString()}
                  </TableCell>
                  <TableCell className="sticky right-0 z-50 !bg-[#000]">
                    {
                      (v.order_state.toUpperCase() === 'FAILED'
                        || v.order_state.toUpperCase() === 'COMPLETED') ? null : (
                        <Button
                          type="button"
                          variant="error"
                          className="rounded-full"
                          onClick={() => {
                            cancelOrder(v.order_id);
                          }}
                        >
                          Cancel Order
                        </Button>
                      )
                    }
                  </TableCell>
                </TableRow>
              )
          })}
        </TableBody>
      </Table>
    </>
  )
}