import AssetAvatar from "@/app/components/AssetAvatar";
import { useNodeLsps2JitChannelsQuery } from "@/app/queries/lsp";
import { useContextStore } from "@/app/stores/contextStore";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber } from "@/lib/number";
import { Lsps2JitRgbDto, RgbContractDto } from "@/lib/sdk/generated-types";
import { formatAddress } from "@/lib/utils";

export function LSPS2Orders({contracts}: {contracts: RgbContractDto[]}) {
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const ordersQuery = useNodeLsps2JitChannelsQuery(activeNodeId, {
    enabled: !!activeNodeId
  });

  const list = ordersQuery.data?.channels || [];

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
            <TableHead>STATUS</TableHead>
            <TableHead>BUYER</TableHead>
            <TableHead>ASSET</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.map((v) => {
            return (
              <TableRow
                key={v.user_channel_id}
                className="h-14 cursor-pointer"
              >
                <TableCell>
                  {v.rgb ? 'BTC/RGB' : 'BTC'}
                </TableCell>
                <TableCell>
                  <Badge>{v.state}</Badge>
                </TableCell>
                <TableCell>
                  {formatAddress(v.counterparty_node_id, 12)}
                </TableCell>
                <TableCell>
                  {v.rgb ? renderAsset(v.rgb) : '-'}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </>
  )
}