import AssetAvatar from "@/app/components/AssetAvatar";
import Row from "@/app/components/Row";
import WalletBtcBalance from "@/app/components/WalletBtcBalance";
import { useContextStore } from "@/app/stores/contextStore";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useRef } from "react";

interface IProps {
  onClose: () => void;
}
export default function SellDialog(props: IProps) {
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;
  const btcBalanceRef = useRef<string>('0');

  const pay = () => {}

  return (
    <Dialog open onOpenChange={props.onClose}>
      <DialogContent className="w-[560px]">
        <DialogHeader>
          <DialogTitle>Sell Confirm</DialogTitle>
        </DialogHeader>

        <div className="relative flex justify-between items-center">
          <div>
            <label className="text-xs text-secondary-foreground">Sell</label>
            <div className="mt-2 leading-10">
              <span className="text-[34px] font-bold">1000</span>
              <span className="text-xl font-bold ml-1">RGB</span>
            </div>
          </div>
          <div>
            <AssetAvatar
              className="w-10 h-10"
              name="AAA"
            />
          </div>
        </div>
        <div className="relative flex justify-between items-center">
          <div>
            <label className="text-xs text-secondary-foreground">Receive</label>
            <div className="mt-2 leading-10">
              <span className="text-[34px] font-bold">5000</span>
              <span className="text-xl font-bold ml-1">sats</span>
            </div>
          </div>
          <div>
            <AssetAvatar
              className="w-10 h-10"
              name="BTC"
            />
          </div>
        </div>

        <div>
          <div className="bg-background-3 rounded-3xl space-y-4 px-4 py-4">
            <Row
              className="text-secondary-foreground"
              label="Receive"
              value={<span className="font-medium text-foreground">2000 sats</span>}
            />
            <Row
              className="text-secondary-foreground"
              label="Carrier"
              value={<span className="font-medium text-foreground">2000 msats</span>}
            />
            <Row
              className="text-secondary-foreground"
              label="Expiry"
              value={<span className="font-medium text-foreground">24h</span>}
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="destructive"
            size="lg"
            className="w-full rounded-full"
            onClick={props.onClose}
          >Back</Button>

          <Button
            variant="white"
            size="lg"
            className="w-full rounded-full"
            onClick={pay}
          >Confirm</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}