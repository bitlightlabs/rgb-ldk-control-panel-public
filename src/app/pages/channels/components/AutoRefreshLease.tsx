import type { ChannelDetailsExtendedDto } from "@/lib/sdk/generated-types"
import { useEffect } from "react"
import { useContextStore } from "@/app/stores/contextStore"
import { nodeLsps7Channels, nodeLsps7OrderGet } from "@/lib/commands"

export default function AutoRefreshLease(props: { channel: ChannelDetailsExtendedDto }) {
  const currentContext = useContextStore(s => s.currentContext)
  const activeNodeId = currentContext?.node_id

  const refresh = async () => {
    const channel: ChannelDetailsExtendedDto = props.channel
    if (!activeNodeId || !channel.lsp) {
      return
    }

    try {
      const lsp = channel.lsp
      const lspPubkey = lsp.pubkey
      const lspChannels = await nodeLsps7Channels(activeNodeId, lspPubkey)

      let currentChannel = null
      for (const item of lspChannels.channels) {
        // lsps1: original_lsps1_order_id = channel.lsp.order_id
        // lsps2: short_channel_id = channel.short_channel_id
        //    || channel.inbound_scid_alias || channel.outbound_scid_alias
        if (lsp.protocol === "lsps1" && item.original_lsps1_order_id === lsp.order_id) {
          currentChannel = item
          break
        }

        const scid = item.short_channel_id.split("x")
        const scidInt = (BigInt(scid[0]) << 40n) + (BigInt(scid[1]) << 16n) + BigInt(scid[2])
        if (
          lsp.protocol === "lsps2" &&
          (scidInt === BigInt(channel.short_channel_id ?? 0) ||
            scidInt === BigInt(channel.inbound_scid_alias ?? 0) ||
            scidInt === BigInt(channel.outbound_scid_alias ?? 0))
        ) {
          currentChannel = item
          break
        }
      }

      if (!currentChannel) {
        return
      }

      if (!currentChannel.extension_order_ids || currentChannel.extension_order_ids.length === 0) {
        return
      }

      for (const item of currentChannel.extension_order_ids) {
        await nodeLsps7OrderGet(activeNodeId, item)
      }
    } catch (e) {}
  }

  useEffect(() => {
    refresh()
  }, [])

  return null
}
