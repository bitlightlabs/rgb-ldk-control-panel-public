import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Content, ContentHeader, ContentWrapper } from "@/app/components/ContentWrapper";
import { Tabs, TabsList } from "@/components/ui/tabs";
import TabsCustomerTrigger from "../buy-channel/components/TabTrigger";
import { Field, FieldLabel } from "@/components/ui/field";
import MakerSelect from "./components/MakerSelect";
import { LspConnectionInfo, LspPricingAsset } from "@/lib/sdk/types";
import { useContextStore } from "@/app/stores/contextStore";
import { nodeQueryLspQuote, nodeRfqExecution } from "@/lib/commands";
import MakerAssetSelect from "./components/MakerAssetSelect";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useNodeRfqBuyPrepareMutation, useNodeRfqBuyQuoteMutation, useNodeRfqSellPrepareMutation } from "@/app/mutations/rfq";
import { sleep } from "@/lib/utils";
import { toast } from "sonner";
import { errorToText } from "@/lib/errorToText";
import BuyDialog from "./components/BuyDialog";
import SellDialog from "./components/SellDialog";


export default function RFQ() {
  const nav = useNavigate()
  const currentContext = useContextStore((s) => s.currentContext);
  const [type, setType] = useState("BUY");

  const changeType = (type: string) => {
    setType(type);
  }

  return (
    <ContentWrapper className="mb-10">
      <ContentHeader title="Buy Or Sell Assets" onBack={() => nav(-1)} />
      <Content className="space-y-8">
        <Tabs value={type} onValueChange={changeType}>
          <TabsList className="h-10 px-1 py-1 inline-flex bg-background gap-1 rounded-full">
            <TabsCustomerTrigger page="BUY" />
            <TabsCustomerTrigger page="SELL" />
          </TabsList>
        </Tabs>
        {
          type === "BUY" ? <Buy /> : <Sell />
        }
      </Content>
    </ContentWrapper>
  )
}

function Buy() {
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedContract, setSelectedContract] = useState<LspPricingAsset | null>(null);
  const [selectedMaker, setSelectedMaker] = useState<LspConnectionInfo | null>(null);
  const [makerAssets, setMakerAssets] = useState<LspPricingAsset[] | null>(null);
  const [rgbAssetAmount, setRgbAssetAmount] = useState("");
  const [executionId, setExecutionId] = useState<string>("");

  const nodeRfqBuyPrepareMutation = useNodeRfqBuyPrepareMutation();
  const nodeRfqBuyQuoteMutation = useNodeRfqBuyQuoteMutation()

  const preQueryLspInfo = async (lsp: LspConnectionInfo) => {
    if(!activeNodeId) {
      return;
    }
    try {
      const res = await nodeQueryLspQuote(activeNodeId, lsp.pubkey);
      const find = res.lsps[0];
      if(!find) {
        return;
      }
      const assets = find.info.rgb.rgb_assets || []
      setMakerAssets(assets);
    } catch(e) {}
  }

  const changeMaker = (maker: LspConnectionInfo) => {
    setSelectedMaker(maker);
    preQueryLspInfo(maker);
  }

  const changeRgbAmount = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRgbAssetAmount(e.target.value);
  }

  const getQuote = async () => {
    if(!activeNodeId) {
      return;
    }

    try {
      setLoading(true);

      // 1. Prepare buy
      const precision = selectedContract?.precision ?? 0;
      const assetAmount = BigInt(rgbAssetAmount) * BigInt(18 ** precision)
      const prepareData = {
        maker: selectedMaker?.pubkey,
        asset_id: selectedContract?.asset_id ?? "",
        channel_id: "--",
        rgb_amount: assetAmount.toString(),
        max_invoice_msat: BigInt(100_000_000).toString(),
        desired_validity_secs: 600
      }
      const prepareRes = await nodeRfqBuyPrepareMutation.mutateAsync({ nodeId: activeNodeId, request: prepareData });
      const executionId = prepareRes.data.execution_id;

      // // 2. Request quote
      // await nodeRfqBuyQuoteMutation.mutateAsync({ nodeId: activeNodeId, executionId });

      // // 3. Poll quote detail
      // let terms: any = null;
      // for (let i = 0; i < 30; i++) {
      //   const res = await nodeRfqExecution(activeNodeId, executionId);
      //   if (res.data.terms) {
      //     terms = res.data.terms;
      //     break;
      //   }
      //   await sleep(1000);
      // }

      // if(!terms) {
      //   throw new Error("Failed to get quote details");
      // }

      // 4. Show quote details
    
    } catch(e) {
      toast.error(errorToText(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Field>
        <FieldLabel>Maker</FieldLabel>
        <MakerSelect
          value={selectedMaker}
          onChange={changeMaker}
        />
      </Field>
      <Field>
        <FieldLabel>
          Receive Asset
        </FieldLabel>
        <MakerAssetSelect
          contracts={makerAssets ?? []}
          selectedAssetId={selectedContract?.asset_id ?? ""}
          onChange={(contract) => setSelectedContract(contract)}
        />
        <Input
          className="bg-background-4"
          slot={<span>{selectedContract?.ticker}</span>}
          value={rgbAssetAmount}
          onChange={changeRgbAmount}
        />
      </Field>

      <Button
        variant="white"
        size="lg"
        className="w-full rounded-full"
        disabled={!selectedMaker || !!selectedContract || !rgbAssetAmount}
        onClick={getQuote}
      >Next</Button>

      {showConfirm ? (
        <BuyDialog
          executionId={executionId}
          onClose={() => setShowConfirm(false)}
        />
      ) : null}
    </>
  )
}

function Sell() {
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedContract, setSelectedContract] = useState<LspPricingAsset | null>(null);
  const [selectedMaker, setSelectedMaker] = useState<LspConnectionInfo | null>(null);
  const [makerAssets, setMakerAssets] = useState<LspPricingAsset[] | null>(null);
  const [rgbAssetAmount, setRgbAssetAmount] = useState("");
  const [executionId, setExecutionId] = useState<string>("");

  const nodeRfqBuyPrepareMutation = useNodeRfqBuyPrepareMutation();
  const nodeRfqBuyQuoteMutation = useNodeRfqBuyQuoteMutation();
  const nodeRfqSellPrepareMutation = useNodeRfqSellPrepareMutation();
  

  const preQueryLspInfo = async (lsp: LspConnectionInfo) => {
    if(!activeNodeId) {
      return;
    }
    try {
      const res = await nodeQueryLspQuote(activeNodeId, lsp.pubkey);
      const find = res.lsps[0];
      if(!find) {
        return;
      }
      const assets = find.info.rgb.rgb_assets || []
      setMakerAssets(assets);
    } catch(e) {}
  }

  const changeMaker = (maker: LspConnectionInfo) => {
    setSelectedMaker(maker);
    preQueryLspInfo(maker);
  }

  const changeRgbAmount = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRgbAssetAmount(e.target.value);
  }

  const getQuote = async () => {
    if(!activeNodeId) {
      return;
    }

    //  setShowConfirm(true)
    //  return

    try {
      setLoading(true);

      // 1. Prepare sell
      await nodeRfqSellPrepareMutation.mutateAsync({
        nodeId: activeNodeId,
        request: {
          "maker": "02a1633cafcc01ebfb6d78e39f687a1f0995c62fc95f51ead10a02ee0be551b5af",
          "asset_id": "rgb:27Vq93m-GgXG948-2z2P6pZ-Dk9P13a-7W9f2Qy-mS8c2F4",
          "channel_id": "4b5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d",
          "max_rgb_amount": "50",
          "max_carrier_msat": "5000000",
          "invoice": "lnbc200u1p3merchantinvoice..."
        },
      });
      
    
    } catch(e) {
      toast.error(errorToText(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Field>
        <FieldLabel>Maker</FieldLabel>
        <MakerSelect
          value={selectedMaker}
          onChange={changeMaker}
        />
      </Field>
      <Field>
        <FieldLabel>
          Sell Asset
        </FieldLabel>
        <MakerAssetSelect
          contracts={makerAssets ?? []}
          selectedAssetId={selectedContract?.asset_id ?? ""}
          onChange={(contract) => setSelectedContract(contract)}
        />
        <Input
          className="bg-background-4"
          slot={<span>{selectedContract?.ticker}</span>}
          value={rgbAssetAmount}
          onChange={changeRgbAmount}
        />
      </Field>

      <Button
        variant="white"
        size="lg"
        className="w-full rounded-full"
        disabled={!selectedMaker}
        onClick={getQuote}
      >Next</Button>

      {showConfirm ? (
        <SellDialog
          onClose={() => setShowConfirm(false)}
        />
      ) : null}
    </>
  )
}
