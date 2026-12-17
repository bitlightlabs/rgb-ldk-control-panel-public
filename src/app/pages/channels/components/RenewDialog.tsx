import { useState } from "react";
import SwitchButtons from "@/app/components/SwitchButtons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { calculateExpiryTime } from "@/lib/channel";
import type { ChannelDetailsExtendedDto } from "@/lib/sdk/generated-types";
import { toast } from "sonner";
import { errorToText } from "@/lib/errorToText";
import { BITCOIN_MONTH_BLOCKS } from "@/app/config/constant";
import { useNodeLsps7OrderMutation } from "@/app/mutations/lsp";
import { useContextStore } from "@/app/stores/contextStore";
import { nodeLsps7Channels } from "@/lib/commands";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList } from "@/components/ui/tabs";
import TabsCustomerTrigger from "../buy-channel/components/TabTrigger";
import { QRCodeSVG } from "qrcode.react";
import Row from "@/app/components/Row";
import { CopyTextInline } from "@/app/components/CopyText";
import { Separator } from "@/components/ui/separator";
import { useNodeMainBalancesQuery } from "@/app/queries/node";
import { Input } from "@/components/ui/input";
import Fee from "@/app/components/Fee";
import { useNodeWalletSendMutation } from "@/app/mutations/wallet";
import IconSuccess from "@/app/icons/success";

interface IProps {
  channel: ChannelDetailsExtendedDto
  onClose: () => void
}
export default function RenewDialog(props: IProps) {
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'form' | 'pay' | 'qr' | 'done'>('form');
  const [renewTerm, setRenewTerm] = useState('');
  const [orderData, setOrderData] = useState<any>(null);
  const [feeRate, setFeeRate] = useState("0");
  const [type, setType] = useState<'On-chain' | 'Lightning (Bolt11)'>("Lightning (Bolt11)");
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const balancesQuery = useNodeMainBalancesQuery(activeNodeId, {
    enabled: !!activeNodeId,
  });
  const lsps7OrderMutation = useNodeLsps7OrderMutation();
  const walletSendMutation = useNodeWalletSendMutation();

  const renew = async () => {
    if(!activeNodeId) {
      return;
    }

    const channel = props.channel;
    const lsp = channel.lsp;
    if(!lsp) {
      return;
    }

    try {
      setLoading(true);

      // Renew lease must use LSPS7 channel data
      let currentChannel = null;
      const lspChannels = await nodeLsps7Channels(activeNodeId, lsp.pubkey);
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
        throw new Error("Current channel can not renew lease");
      }

      const month = Number(renewTerm);
      const blocks = month * BITCOIN_MONTH_BLOCKS;
      const payload = {
        lsp_node_id: lsp.pubkey,
        short_channel_id: currentChannel.short_channel_id,
        channel_extension_expiry_blocks: blocks
      };

      const res = await lsps7OrderMutation.mutateAsync({
        nodeId: activeNodeId,
        order: payload
      });

      // Direct pay
      const toPay = res.payment.onchain.order_total_sat;
      const walletBalance = balancesQuery.data?.btc.onchain_total_sats ?? '0'
  
      setOrderData(res);
      if(BigInt(walletBalance) > BigInt(toPay)) {
        setStep('pay');
      } else {
        setStep('qr');
      }
    } catch(e) {
      toast.error(errorToText(e));
    } finally {
      setLoading(false);
    }
  }

  const sendBtc = async () => {
    if(!activeNodeId || !orderData) {
      return;
    }

    try {
      const address = orderData.payment.onchain.address ?? '';
      const total = orderData.payment.onchain.order_total_sat ?? '0';
      const orderId = orderData.order_id;
      await walletSendMutation.mutateAsync({
        nodeId: activeNodeId,
        request: {
          address: address,
          amount_sats: total,
          fee_rate_sats_per_vb: Number(feeRate),
        }
      });

      setStep('done');
    } catch (e) {
      toast.error(errorToText(e));
    }
  }

  const renderBolt11Qr = () => {
    const invoice = orderData?.payment.bolt11.invoice;
    if(!invoice) {
      return null;
    }

    return (
      <QRCodeSVG
        value={invoice}
        size={280}
        marginSize={2}
      />
    );
  }

  const renderAddressQr = () => {
    const address = orderData?.payment.onchain.address;
    if(!address) {
      return null;
    }

    return (
      <QRCodeSVG
        value={address}
        size={280}
        marginSize={2}
      />
    );
  }

  const renderForm = () => {
    return (
      <>
        <div className="space-y-4">
          <Field>
            <FieldLabel>Current Expiry Time</FieldLabel>
              {calculateExpiryTime(props.channel)}
          </Field>
          <Field>
            <FieldLabel>Renew Lease Term</FieldLabel>
              <SwitchButtons
                list={[
                  {label: '1 month', value: '1'},
                  {label: '2 month', value: '2'},
                  {label: '3 month', value: '3'},
                  {label: '4 month', value: '4'},
                ]}
                onChange={(value) => setRenewTerm(value)}
              />
          </Field>
        </div>
        <DialogFooter>
          <Button
            variant="destructive"
            type="button"
            size="lg"
            className="rounded-full flex-1"
            onClick={props.onClose}
          >
            Cancel
          </Button>
          <Button
            variant="white"
            type="button"
            size="lg"
            className="rounded-full flex-1"
            disabled={loading || balancesQuery.isPending}
            onClick={renew}
          >
            Confirm
          </Button>
        </DialogFooter>
      </>
    )
  }
  const renderPay = () => {
    return (
      <>
        <Field>
          <FieldLabel>Fee</FieldLabel>
          <div>
            <Input
              className="bg-background-4"
              readOnly
              value={orderData?.payment.onchain.order_total_sat ?? ''}
            />
          </div>
        </Field>
        <Field>
          <FieldLabel>Fee</FieldLabel>
          <div>
            <Fee onFeeChange={setFeeRate} />
          </div>
        </Field>
        <div className="flex gap-3">
          <Button
            type="button"
            size="lg"
            variant="destructive"
            className="bg-background-3 w-[120px] shrink-0 rounded-full"
            onClick={() => setStep('qr')}
          >Cancel</Button>
          <Button
            type="button"
            size="lg"
            variant="white"
            className="flex-1 rounded-full"
            disabled={feeRate === '0' || !orderData}
            loading={walletSendMutation.isPending}
            onClick={sendBtc}
          >Pay</Button>
        </div>
      </>
    )
  }

  const renderQr = () => {
    return (
      <>
        <div>
          <div className="h-5 flex gap-2 items-center justify-center">
            <Spinner className="text-secondary-foreground" />
            <span className="text-base text-secondary-foreground">Waiting for payment</span>
          </div>
          <div className="mt-3 leading-7 text-xl font-bold text-center">
            {
              type === 'On-chain'
                ? orderData?.payment.onchain.order_total_sat
                : orderData?.payment.bolt11.order_total_sat
            } sats
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center">
          <Tabs value={type} onValueChange={setType as any}>
            <TabsList className="h-10 px-1 py-1 inline-flex bg-background gap-1 rounded-full">
              <TabsCustomerTrigger page="Lightning (Bolt11)" />
              <TabsCustomerTrigger page="On-chain" />
            </TabsList>
          </Tabs>
          <div className="mt-6 w-[280px] h-[280px] mx-auto overflow-hidden rounded-2xl">
            {type === "On-chain" ? renderAddressQr() : renderBolt11Qr()}
          </div>
        </div>

        <div className="mt-6 bg-background-3 rounded-3xl space-y-4 px-4 py-4">
          <Row
            className="text-secondary-foreground"
            label={type === "On-chain"
              ? "On-chain Address"
              : "Lightning Invoice (Bolt11)"
            }
            value={
              <span className="text-foreground font-medium">
                <CopyTextInline
                  text={type === "On-chain"
                    ? orderData?.payment.onchain.address || ""
                    : orderData?.payment.bolt11.invoice || ""
                  }
                />
              </span>
            }
          />
          <Separator className="bg-background-2" />
          <Row
            className="text-secondary-foreground"
            label="Order ID"
            value={
              <span className="text-foreground font-medium">
                <CopyTextInline
                  text={orderData?.order_id || ""}
                />
              </span>
            }
          />
        </div>
        <div className="mt-4 text-base text-secondary-foreground">
          The payment amount must not be less than the order amount; otherwise, the purchase will fail.
        </div>

        <div className="mt-8">
          <Button
            variant="destructive"
            size="lg"
            className="w-full rounded-full"
            loading={loading}
            disabled={loading}
            onClick={props.onClose}
          >Done</Button>
        </div>
      </>
    )
  }

  const renderDone = () => {
    return (
      <>
        <div className="h-[100px] flex justify-center items-center">
          <IconSuccess />
        </div>
        <DialogFooter>
          <Button
            variant="destructive"
            type="button"
            size="lg"
            className="rounded-full flex-1"
            onClick={props.onClose}
          >
            Done
          </Button>
        </DialogFooter>
      </>
    )
  }

  return (
    <Dialog
      open={true}
      onOpenChange={props.onClose}
    >
      <DialogContent className="w-[560px]">
        <DialogHeader>
          <DialogTitle>Renew lease</DialogTitle>
        </DialogHeader>
        {
          step === 'form' ? renderForm() : (
            step === 'pay' ? renderPay() : (
              step === 'qr' ? renderQr() : renderDone()
            )
          )
        }
      </DialogContent>
    </Dialog>
  )
}