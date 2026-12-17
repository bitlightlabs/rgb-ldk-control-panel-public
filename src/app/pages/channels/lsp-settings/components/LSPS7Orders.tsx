import AssetAvatar from "@/app/components/AssetAvatar";
import { BITCOIN_MONTH_BLOCKS } from "@/app/config/constant";
import { useNodeLsps7OrdersQuery } from "@/app/queries/lsp";
import { useContextStore } from "@/app/stores/contextStore";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber } from "@/lib/number";
import { Lsps2JitRgbDto, RgbContractDto } from "@/lib/sdk/generated-types";
import { formatAddress } from "@/lib/utils";

export function LSPS7Orders({contracts}: {contracts: RgbContractDto[]}) {
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const ordersQuery = useNodeLsps7OrdersQuery(activeNodeId, {
    enabled: !!activeNodeId
  });

  const list = ordersQuery.data?.orders || [];

  const renderAsset = (rgb: Lsps2JitRgbDto | null) => {
    if(!rgb) {
      return null;
    }

    const find = contracts.find((c) => c.contract_id === rgb.contract_id);
    if(!find) {
      return null;
    }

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

  return (
    <>
      <Table style={{minWidth: 'max-content'}}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>TYPE</TableHead>
            <TableHead>BUYER</TableHead>
            <TableHead>ORDER STATUS</TableHead>
            <TableHead>PAYMENT STATUS</TableHead>
            <TableHead>LEASE TERM</TableHead>
            <TableHead>TOTAL</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.map((v: any) => {
            return (
              <TableRow
                key={v.order_id}
                className="h-14 cursor-pointer"
              >
                <TableCell>
                  {v.asset_id ? 'BTC/RGB' : 'BTC'}
                </TableCell>
                <TableCell>
                  {formatAddress(v.counterparty_node_id, 12)}
                </TableCell>
                <TableCell>
                  <Badge>{v.order_state}</Badge>
                </TableCell>
                <TableCell>
                  <Badge>{v.payment_state}</Badge>
                </TableCell>
                <TableCell>
                  {v.extension_blocks / BITCOIN_MONTH_BLOCKS} month
                </TableCell>
                <TableCell>{v.onchain_total_sat} sats</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </>
  )
}