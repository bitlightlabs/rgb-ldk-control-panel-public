import { BITCOIN_MONTH_BLOCKS } from "@/app/config/constant";
import type { ChannelDetailsExtendedDto } from "./sdk/generated-types";

export function calculateExpiryTime(channel: ChannelDetailsExtendedDto) {
  if(!channel.lsp) {
    return '';
  }
  const monthMSecs = 1000 * 60 * 60 * 24 * 30;
  let month = (Number(channel.lsp.expires_at_height || 0)
    - (Number(channel.lsp.funded_at_height || 0)))
    / Number(BITCOIN_MONTH_BLOCKS);
  month = Math.ceil(month);

  const createAt = Number(channel.lsp.created_at_unix_secs) * 1000;
  const expiryTime = new Date(monthMSecs * month + createAt);
  return expiryTime.toLocaleDateString();
}
