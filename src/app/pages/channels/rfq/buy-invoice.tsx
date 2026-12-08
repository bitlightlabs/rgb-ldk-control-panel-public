import { Content, ContentHeader, ContentWrapper } from "@/app/components/ContentWrapper";
import { CopyTextInline } from "@/app/components/CopyText";
import Row from "@/app/components/Row";
import { useNodeRfqBuyInvoiceMutation } from "@/app/mutations/rfq";
import { useContextStore } from "@/app/stores/contextStore";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { RfqBuyInvoiceDto } from "@/lib/sdk/generated-types";
import { sleep } from "@/lib/utils";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { errorToText } from "@/lib/errorToText";
import { useNavigate, useSearchParams } from "react-router-dom";
import { formatNumber } from "@/lib/number";
import { QRCodeSVG } from "qrcode.react";
// import { nodeRfqExecution } from "@/lib/commands";

export default function BuyInvoice() {
  const [loading, setLoading] = useState(false);
  const [invoiceData, setInvoiceData] = useState<RfqBuyInvoiceDto | null>(null);
  const nav = useNavigate();
  const [search] = useSearchParams()
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const nodeRfqBuyInvoiceMutation = useNodeRfqBuyInvoiceMutation();
  const executionId = search.get("execution_id");

  const checkPayment = async () => {
    nav(-1);
    // if(!activeNodeId || !executionId) {
    //   return;
    // }
    // try {
    //   const data = await nodeRfqExecution(
    //     activeNodeId!,
    //     executionId
    //   );
    // } catch(e) {
    //   toast.error(errorToText(e));
    // }
  }

  const pay = async () => {
    if(!activeNodeId || !executionId) {
      return;
    }

    try {
      setLoading(true);

      // Show invoice
      let invoiceData: RfqBuyInvoiceDto | null = null;
      for (let i = 0; i < 10; i++) {
        await sleep(4000);
        const invRes = await nodeRfqBuyInvoiceMutation.mutateAsync({
          nodeId: activeNodeId!,
          executionId: executionId
        });
        if (invRes && invRes.invoice) {
          invoiceData = invRes;
          break;
        }
      }

      setInvoiceData(invoiceData);

    } catch(e) {
      toast.error(errorToText(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    pay();
  }, []);

  return (
    <ContentWrapper className="mb-10">
      <ContentHeader title="Buy Channel" onBack={() => nav(-1)} />
      <Content>
        <div className="mt-8">
          <div className="h-5 flex gap-2 items-center justify-center">
            <Spinner className="text-secondary-foreground" />
            <span className="text-base text-secondary-foreground">Waiting for payment</span>
          </div>
          <div className="mt-3 leading-7 text-xl font-bold text-center">
            {BigInt(invoiceData?.amount_msat ?? 0) / BigInt(1000)} sats
          </div>
          <div className="mt-3 leading-5 text-base text-secondary-foreground text-center">
            = {formatNumber((BigInt(invoiceData?.amount_msat ?? 0) / BigInt(1000)).toString(), 8)} BTC
          </div>
        </div>

        <div className="mt-6 w-[280px] h-[280px] flex justify-center items-center mx-auto overflow-hidden rounded-2xl">
          {
            loading ? <Spinner className="text-secondary-foreground" /> : (
              <QRCodeSVG
                value={invoiceData?.invoice ?? ""}
                size={280}
                marginSize={2}
              />
            )
          }
        </div>

        <div className="mt-6 bg-background-3 rounded-3xl space-y-4 px-4 py-4">
          <Row
            className="text-secondary-foreground"
            label={"Lightning Invoice (Bolt11)"}
            value={
              <span className="text-foreground font-medium">
                <CopyTextInline
                  text={invoiceData?.invoice ?? ""}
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
            disabled={loading}
            onClick={checkPayment}
          >Done</Button>
        </div>
      </Content>
    </ContentWrapper>
  )
}