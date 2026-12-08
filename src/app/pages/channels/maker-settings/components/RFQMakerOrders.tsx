import AssetAvatar from "@/app/components/AssetAvatar";
import { useNodeRfqExecutionCancelMutation } from "@/app/mutations/rfq";
import { useNodeRfqExecutionsQuery } from "@/app/queries/rfq";
import { useContextStore } from "@/app/stores/contextStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber } from "@/lib/number";
import type { RfqExecutionDto, RgbContractDto } from "@/lib/sdk/generated-types";

export default function RFQMakerOrders({contracts}: {contracts: RgbContractDto[]}) {
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const nodeRfqExecutionCancelMutation = useNodeRfqExecutionCancelMutation();
  const ordersQuery = useNodeRfqExecutionsQuery(activeNodeId, {
    enabled: !!activeNodeId
  });

  const list = ordersQuery.data || [];

  const renderAsset = (term: RfqExecutionDto) => {
    if(!term) {
      return null;
    }

    const assetId = term.terms?.asset_id ?? ''
    const find = contracts.find((c) => c.contract_id === assetId);
    if(!find) {
      return null;
    }

    const precision = find.precision ?? 0;
    return (
      <div className="flex gap-2 items-center">
        <span>
          {formatNumber(term.terms?.rgb_amount, precision)}
        </span>
        <AssetAvatar className="w-5 h-5" name={find.ticker ?? ''} />
      </div>
    )
  }

  const cancelOrder = async (executionId: string) => {
    try {
      await nodeRfqExecutionCancelMutation.mutateAsync({ nodeId: activeNodeId!, executionId });
      ordersQuery.refetch();
    } catch(e) {}
  }

  return (
    <>
      <Table style={{minWidth: 'max-content'}}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>STATUS</TableHead>
            <TableHead>TYPE</TableHead>
            <TableHead>ASSET AMOUNT</TableHead>
            <TableHead>BTC AMOUNT</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.map((v) => {
            return (
              <TableRow
                key={v.execution_id}
                className="h-14 cursor-pointer"
              >
                <TableCell>
                  <Badge>{v.phase}</Badge>
                </TableCell>
                <TableCell>
                  {v.direction === 'btc_to_rgb' ? 'Buy' : 'Sell'}
                </TableCell>
                <TableCell>
                  {renderAsset(v)}
                </TableCell>
                <TableCell>
                  {formatNumber(v.terms?.invoice_amount_msat, 3)} sats
                </TableCell>
                <TableCell>
                  {
                    v.phase === 'preparing' ? (
                      <Button
                        type="button"
                        variant="error"
                        className="rounded-full"
                        onClick={() => {
                          cancelOrder(v.execution_id);
                        }}
                      >
                        Cancel Order
                      </Button>
                    ) : null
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