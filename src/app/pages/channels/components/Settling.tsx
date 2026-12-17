import { CopyTextInline } from "@/app/components/CopyText";
import { useNodeMainChannelsClosingQuery } from "@/app/queries/node";
import { useContextStore } from "@/app/stores/contextStore";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber } from "@/lib/number";
import { RgbContractDto } from "@/lib/sdk/generated-types";

interface IProps {
  contracts: RgbContractDto[]
}
export function Settling(props: IProps) {
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const channelsClosingQuery = useNodeMainChannelsClosingQuery(activeNodeId, {
    enabled: !!activeNodeId,
  });

  const closingList = channelsClosingQuery.data ?? []

  const formatRgbBalance = (balance: any, contractId: string) => {
    const list = props.contracts ?? [];
    const contract = list.find((c) => c.contract_id === contractId);
    if (!contract) return '--';

    return formatNumber(balance, contract.precision ?? 0) + ' ' + contract.name;
  }

  if(closingList.length === 0) {
    return (
      <div className="h-[586px] flex flex-col justify-center items-center">
        <div className="text-base leading-5">No Channels Settling</div>
        <div className="mt-2 leading-[18px] text-xs text-secondary-foreground">There are currently no channels being settled.</div>
      </div>
    )
  }

  return (
    <Table style={{minWidth: 'max-content'}}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>NODE / TYPE</TableHead>
          <TableHead>STATUS</TableHead>
          <TableHead>BTC BALANCE</TableHead>
          <TableHead>RGB LOCAL / RGB REMOTE</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {closingList.map((v) => {
            return (
              <TableRow
                key={v.channel_id}
                className="h-14 cursor-pointer"
              >
                <TableCell>
                  <div>
                    <CopyTextInline
                      length={12}
                      text={v.channel_id}
                      buttonClassName="text-secondary-foreground"
                    />
                    <div className="mt-1">
                      {v.rgb
                        ? <Badge variant="secondary">BTC/RGB</Badge>
                        : <Badge variant="secondary">BTC</Badge>
                      }
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="destructive">{v.status}</Badge>
                </TableCell>
                <TableCell>
                  {v.btc_balances
                    ? v.btc_balances.reduce((acc, curr) => acc + BigInt(curr.amount_sats), 0n)
                    : '--'} sats
                </TableCell>
                <TableCell>
                  {
                    v.rgb ? (
                      <div>
                        <div>{formatRgbBalance(v.rgb.local_amount, v.rgb.contract_id)}</div>
                        <div>{formatRgbBalance(v.rgb.remote_amount, v.rgb.contract_id)}</div>
                        {
                          v.rgb.sweep_status === 'parked' ? (
                            <Badge variant="destructive">Wallet balance is insufficient. Please top up</Badge>
                          ) : null
                        }
                      </div>
                    ) : (
                      <span>--</span>
                    )
                  }
                  <div></div>
                </TableCell>
              </TableRow>
            )
          })
        }
      </TableBody>
    </Table>
  )
}
