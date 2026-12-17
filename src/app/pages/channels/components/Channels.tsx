import { CopyTextInline } from "@/app/components/CopyText";
import DropMenu from "@/app/components/DropMenu";
import Empty from "@/app/components/Empty";
import IconDelete from "@/app/icons/delete";
import IconPlus from "@/app/icons/IconPlus";
import { useNodeMainChannelsQuery } from "@/app/queries/node";
import { useContextStore } from "@/app/stores/contextStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber } from "@/lib/number";
import { ChannelDetailsExtendedDto, RgbContractDto } from "@/lib/sdk/generated-types";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import CloseDialog from "./CloseDialog";
import RenewDialog from "./RenewDialog";
import IconRefresh from "@/app/icons/refresh";
import { nodeLsps7Channels, nodeLsps7OrderGet } from "@/lib/commands";
import { toast } from "sonner";

interface IProps {
  contracts: RgbContractDto[]
}
export function Channels(props: IProps) {
  const [loading, setLoading] = useState(false);
  const [renewChannelData, setRenewChannelData] = useState<ChannelDetailsExtendedDto | null>(null);
  const nav = useNavigate()
  const [selectedChannel, setSelectedChannel] = useState<ChannelDetailsExtendedDto | null>(null);
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const refresh = () => {
    channelsQuery.refetch();
  }

  const channelsQuery = useNodeMainChannelsQuery(activeNodeId, {
    enabled: !!activeNodeId,
  });
  const list = channelsQuery.data ?? []

  const formatRgbBalance = (balance: any, contractId: string) => {
    const list = props.contracts ?? [];
    const contract = list.find((c) => c.contract_id === contractId);
    if (!contract) return '--';

    return formatNumber(balance, contract.precision ?? 0) + ' ' + contract.name;
  }

  const pickChannel = (id: string) => {
    const list = channelsQuery.data ?? []
    const channel = list.find((c) => c.user_channel_id === id) ?? null;
    setSelectedChannel(channel);
  }

  const initEvent = () => {
    globalThis.addEventListener('user:refresh_channels', refresh)
  }

  const setRenewChannel = (channel: ChannelDetailsExtendedDto) => {
    setRenewChannelData(channel);
  }

  const refreshLease = async (channel: ChannelDetailsExtendedDto) => {
    if(!activeNodeId || !channel.lsp) {
      return;
    }

    try {
      setLoading(true);
      const lsp = channel.lsp;
      const lspPubkey = lsp.pubkey;
      const lspChannels = await nodeLsps7Channels(activeNodeId, lspPubkey);

      let currentChannel = null;
      for(const item of lspChannels.channels) {
        // lsps1: original_lsps1_order_id = channel.lsp.order_id
        // lsps2: short_channel_id = channel.short_channel_id
        //    || channel.inbound_scid_alias || channel.outbound_scid_alias
        if(lsp.protocol === 'lsps1' && item.original_lsps1_order_id === lsp.order_id) {
          currentChannel = item;
          break;
        }

        const scid = item.short_channel_id.split('x')
        const scidInt = (BigInt(scid[0]) << 40n) + (BigInt(scid[1]) << 16n) + BigInt(scid[2])
        if(lsp.protocol === 'lsps2' && (
          scidInt === BigInt(channel.short_channel_id ?? 0)
          || scidInt === BigInt(channel.inbound_scid_alias ?? 0)
          || scidInt === BigInt(channel.outbound_scid_alias ?? 0))
        ) {
          currentChannel = item;
          break;
        }
      }

      if(!currentChannel) {
        return;
      }

      if(!currentChannel.extension_order_ids || currentChannel.extension_order_ids.length === 0) {
        return;
      }

      for(const item of currentChannel.extension_order_ids) {
        await nodeLsps7OrderGet(activeNodeId, item);
      }

      toast.success('Lease refreshed successfully');
    } catch(e) {
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    initEvent();

    return () => {
      globalThis.removeEventListener('user:refresh_channels', refresh)
    }
  }, []);

  if(list.length === 0) {
    return (
      <div className="h-[586px] flex-1 flex justify-center items-center">
        <Empty
          title="No Channels Found"
          subTitle="You don't have any open channels yet. Create a channel to start using Lightning Network."
          action={
            <Button
              variant="destructive"
              size="lg"
              className="rounded-full"
              onClick={() => nav('/dashboard/channels/open')}
            >
              <IconPlus style={{width: '20px', height: '20px'}} />
              <span>Open Channel</span>
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <>
      <Table style={{minWidth: 'max-content'}}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>NODE / TYPE</TableHead>
            <TableHead>STATUS</TableHead>
            <TableHead>CAPACITY</TableHead>
            <TableHead>OUTBOUND / BALANCE</TableHead>
            <TableHead>RGB LOCAL / RGB REMOTE</TableHead>
            <TableHead className="text-right"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.map((v) => {
            const actions: any[] = [
              {
                disabled: !v.is_channel_ready || loading,
                label: <span className="text-error">Close Channel</span>,
                icon: <IconDelete className="text-error" />,
                data: v.user_channel_id,
                onClick: pickChannel
              }
            ]

            if(v.lsp) {
              actions.push({
                disabled: !v.is_channel_ready || loading,
                label: <span>Renew Lease</span>,
                icon: <IconPlus />,
                data: v,
                onClick: setRenewChannel
              }, {
                disabled: !v.is_channel_ready || loading,
                label: <span>Refresh Lease</span>,
                icon: <IconRefresh />,
                data: v,
                onClick: refreshLease
              })
            }

            return (
              <TableRow
                key={v.user_channel_id}
                className="h-14 cursor-pointer"
                onClick={() => nav('/dashboard/channels/detail?id=' + v.user_channel_id)}
              >
                <TableCell>
                  <div>
                    <CopyTextInline
                      length={12}
                      text={v.user_channel_id}
                      buttonClassName="text-secondary-foreground"
                    />
                    <div className="mt-1">
                      {v.rgb_balance
                        ? <Badge variant="secondary">BTC/RGB</Badge>
                        : <Badge variant="secondary">BTC</Badge>
                      }
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {v.is_channel_ready
                    ? <Badge variant="success">READY</Badge>
                    : <Badge variant="destructive">PENDING</Badge>}
                </TableCell>
                <TableCell>{v.channel_value_sats} sats</TableCell>
                <TableCell>
                  <div>{formatNumber(v.outbound_capacity_msat, 3)} sats</div>
                  <div>{formatNumber(v.local_balance_msat ?? 0, 3)} sats</div>
                </TableCell>
                <TableCell>
                  {
                    v.rgb_balance ? (
                      <div>
                        <div>{formatRgbBalance(v.rgb_balance.local_amount, v.rgb_balance.contract_id)}</div>
                        <div>{formatRgbBalance(v.rgb_balance.remote_amount, v.rgb_balance.contract_id)}</div>
                      </div>
                    ) : (
                      <span>--</span>
                    )
                  }
                </TableCell>
                <TableCell>
                  <DropMenu
                    direaction="horizontal"
                    variant="ghost"
                    list={actions}
                  />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      {/* Close channel dialog */}
      {selectedChannel !== null ? (
        <CloseDialog
          onClose={() => setSelectedChannel(null)}
          onSuccess={() => channelsQuery.refetch()}
          contracts={props.contracts}
          selectedChannel={selectedChannel}
        />
      ) : null}

      {
        renewChannelData !== null ? (
          <RenewDialog
            channel={renewChannelData}
            onClose={() => setRenewChannelData(null)}
          />
        ) : null
      }
    </>
  )
}
