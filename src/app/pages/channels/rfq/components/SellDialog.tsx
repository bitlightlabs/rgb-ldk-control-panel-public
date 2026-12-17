import AssetAvatar from "@/app/components/AssetAvatar";
import Row from "@/app/components/Row";
import { useNodeRfqSellConfirmMutation, useNodeRfqSellExecuteMutation } from "@/app/mutations/rfq";
import { useContextStore } from "@/app/stores/contextStore";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { nodeRfqExecution } from "@/lib/commands";
import { errorToText } from "@/lib/errorToText";
import { formatNumber } from "@/lib/number";
import { RfqTermsDto } from "@/lib/sdk/generated-types";
import { sleep } from "@/lib/utils";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface IProps {
  executionId: string;
  quoteTerms: RfqTermsDto;
  assetName: string;
  assetPrecision: number;
  onClose: () => void;
}
export default function SellDialog(props: IProps) {
  const { quoteTerms, assetName, assetPrecision } = props;
  const nav = useNavigate();
  const [loading, setLoading] = useState(false);
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const nodeRfqSellConfirmMutation = useNodeRfqSellConfirmMutation();
  const nodeRfqSellExecuteMutation = useNodeRfqSellExecuteMutation();

  const pay = async () => {
    if(!activeNodeId) {
      return;
    }

    try {
      setLoading(true);

      // 1. Confirm sell
      await nodeRfqSellConfirmMutation.mutateAsync({
        nodeId: activeNodeId,
        executionId: props.executionId
      });

      // 2. Wait for maker ready
      let error = '';
      for (let i = 0; i < 8; i++) {
        await sleep(4000);
        const res = await nodeRfqExecution(activeNodeId, props.executionId);

        // Check for failure in the execution response
        if(res.last_failure) {
          error = res.last_failure.detail;
          break;
        }

        // Failed, Cancelled, Expired
        if(res.phase === 'failed' || res.phase === 'cancelled' || res.phase === 'expired') {
          error = `Execution ${res.phase}`;
          break;
        }

        if(res.readiness === 'ready') {
          break;
        }
      }

      if(error) {
        throw new Error(error);
      }

      // 3. Execute sell
      await nodeRfqSellExecuteMutation.mutateAsync({
        nodeId: activeNodeId,
        executionId: props.executionId
      });

      // nav
      nav('/dashboard/channels/rfq/sell-done?execution_id=' + props.executionId)
    } catch(e) {
      toast.error(errorToText(e));
    } finally {
      setLoading(false);
    }
  }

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
              <span className="text-[34px] font-bold">
                {formatNumber(quoteTerms.rgb_amount, assetPrecision)}
              </span>
              <span className="text-xl font-bold ml-1">{assetName}</span>
            </div>
          </div>
          <div>
            <AssetAvatar
              className="w-10 h-10"
              name={assetName}
            />
          </div>
        </div>
        <div className="relative flex justify-between items-center">
          <div>
            <label className="text-xs text-secondary-foreground">Receive</label>
            <div className="mt-2 leading-10">
              <span className="text-[34px] font-bold">
                {formatNumber(quoteTerms.invoice_amount_msat, 3)}
              </span>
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
              label="Carrier"
              value={
                <span className="font-medium text-foreground">
                  {formatNumber(quoteTerms.carrier_msat, 3)} sats
                </span>
              }
            />
            <Row
              className="text-secondary-foreground"
              label="Routing Fee"
              value={
                <span className="font-medium text-foreground">
                  {formatNumber(quoteTerms.max_routing_fee_msat, 3)} sats
                </span>
              }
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
            loading={loading}
            onClick={pay}
          >Confirm</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}