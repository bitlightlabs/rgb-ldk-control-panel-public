import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Content, ContentHeader, ContentWrapper } from "@/app/components/ContentWrapper";
import { Tabs, TabsList } from "@/components/ui/tabs";
import TabsCustomerTrigger from "../buy-channel/components/TabTrigger";
import { Field, FieldLabel } from "@/components/ui/field";
import { useContextStore } from "@/app/stores/contextStore";
import { nodeMainNodeId, nodeRfqExecution, nodeRfqMakerPolicy } from "@/lib/commands";
import MakerAssetSelect from "./components/MakerAssetSelect";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useNodeRfqBuyPrepareMutation, useNodeRfqBuyQuoteMutation, useNodeRfqSellPrepareMutation, useNodeRfqSellQuoteMutation } from "@/app/mutations/rfq";
import { sleep } from "@/lib/utils";
import { toast } from "sonner";
import { errorToText } from "@/lib/errorToText";
import BuyDialog from "./components/BuyDialog";
import SellDialog from "./components/SellDialog";
import MakerChannelSelect from "./components/MakerChannelSelect";
import type { Bolt11DecodeResponse, ChannelDetailsExtendedDto, RfqMakerPolicyResponse, RfqTermsDto, RgbContractDto } from "@/lib/sdk/generated-types";
import { Textarea } from "@/components/ui/textarea";
import { useContextsQuery, useNodeRgbContractsQuery } from "@/app/queries";
import { useBolt11DecodeMutation } from "@/app/mutations/rgb";
import { formatNumber } from "@/lib/number";
import Row from "@/app/components/Row";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import IconHelp from "@/app/icons/help";

export default function RFQ() {
  const nav = useNavigate()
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
  const [selectedContract, setSelectedContract] = useState<RgbContractDto | null>(null);
  const [rgbAssetAmount, setRgbAssetAmount] = useState("");
  const [selectedChannel, setSelectedChannel] = useState<ChannelDetailsExtendedDto | null>(null);
  const [quoteTerms, setQuoteTerms] = useState<RfqTermsDto | null>(null);
  const [currentExecutionId, setCurrentExecutionId] = useState<string>("");

  const nodeRfqBuyPrepareMutation = useNodeRfqBuyPrepareMutation();
  const nodeRfqBuyQuoteMutation = useNodeRfqBuyQuoteMutation();
  const nodeRgbContractsQuery = useNodeRgbContractsQuery(activeNodeId, {
    enabled: !!activeNodeId
  });
  const contracts = nodeRgbContractsQuery.data?.contracts ?? [];

  const changeRgbAmount = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRgbAssetAmount(e.target.value);
  }

  const changeChannel = (channel: ChannelDetailsExtendedDto) => {
    setSelectedChannel(channel);
  }

  const getQuote = async () => {
    if(!activeNodeId) {
      return;
    }

    if(rgbAssetAmount.includes('.')) {
      toast.error("Invalid asset amount");
      return;
    }

    try {
      setLoading(true);

      // 1. Prepare buy
      const precision = selectedContract?.precision ?? 0;
      const assetAmount = BigInt(rgbAssetAmount) * BigInt(10 ** precision)
      const prepareData = {
        maker: selectedChannel?.counterparty_node_id ?? "",
        asset_id: selectedContract?.contract_id ?? "",
        channel_id: selectedChannel?.channel_id ?? "",
        rgb_amount: assetAmount.toString(),
        // Must greater than `carrier_msat + buy_msat_per_rgb_unit * rgb_amount`
        max_invoice_msat: BigInt(5000_000_000).toString(),
        desired_validity_secs: 600
      };
      const prepareRes = await nodeRfqBuyPrepareMutation.mutateAsync({
        nodeId: activeNodeId,
        request: prepareData
      });
      const executionId = prepareRes.execution_id;

      // 2. Request quote
      await nodeRfqBuyQuoteMutation.mutateAsync({ nodeId: activeNodeId, executionId });

      // 3. Poll quote detail
      let terms: RfqTermsDto | null = null;
      let error = '';
      for (let i = 0; i < 8; i++) {
        await sleep(4000);
        const res = await nodeRfqExecution(activeNodeId, executionId);

        // Check for failure in the execution response
        if(res.last_failure) {
          error = res.last_failure.detail;
          break;
        }

        if (res.terms) {
          terms = res.terms;
          break;
        }
      }

      if(!terms) {
        throw new Error(error || "Failed to get quote details");
      }

      // 4. Show quote details
      setQuoteTerms(terms);
      setCurrentExecutionId(executionId);
      setShowConfirm(true);

    } catch(e) {
      toast.error(errorToText(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Field>
        <FieldLabel>Channel</FieldLabel>
        <MakerChannelSelect
          // makerPubkey={selectedMaker?.pubkey ?? ""}
          onChange={changeChannel}
        />
      </Field>
      <Field>
        <FieldLabel>
          Receive Asset
        </FieldLabel>
        <MakerAssetSelect
          contracts={contracts}
          selectedAssetId={selectedContract?.contract_id ?? ""}
          onChange={(contract) => setSelectedContract(contract)}
        />
        <Input
          className="bg-background-4"
          placeholder="Amount"
          slot={<span>{selectedContract?.ticker}</span>}
          value={rgbAssetAmount}
          onChange={changeRgbAmount}
        />
      </Field>

      <Button
        variant="white"
        size="lg"
        className="w-full rounded-full"
        loading={loading}
        disabled={!selectedChannel || !selectedContract || !rgbAssetAmount}
        onClick={getQuote}
      >Next</Button>

      {showConfirm && quoteTerms ? (
        <BuyDialog
          executionId={currentExecutionId}
          quoteTerms={quoteTerms}
          assetName={selectedContract?.ticker ?? ""}
          assetPrecision={selectedContract?.precision ?? 0}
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
  const [selectedContract, setSelectedContract] = useState<RgbContractDto | null>(null);
  const [rgbAssetAmount, setRgbAssetAmount] = useState("");
  const [selectedChannel, setSelectedChannel] = useState<ChannelDetailsExtendedDto | null>(null);
  const [quoteTerms, setQuoteTerms] = useState<RfqTermsDto | null>(null);
  const [currentExecutionId, setCurrentExecutionId] = useState<string>("");
  const [receiverInvoice, setReceiverInvoice] = useState("");
  const [decodedInvoice, setDecodedInvoice] = useState<Bolt11DecodeResponse | null>(null);
  const [makerPolicy, setMakerPolicy] = useState<RfqMakerPolicyResponse | null>(null);

  const contextsQuery = useContextsQuery();
  const bolt11DecodeMutation = useBolt11DecodeMutation();
  const nodeRfqSellPrepareMutation = useNodeRfqSellPrepareMutation();
  const nodeRfqSellQuoteMutation = useNodeRfqSellQuoteMutation();
  const nodeRgbContractsQuery = useNodeRgbContractsQuery(activeNodeId, {
    enabled: !!activeNodeId
  });
  const contracts = nodeRgbContractsQuery.data?.contracts ?? [];

  const queryContextInfo = async (channel: ChannelDetailsExtendedDto) => {
    const list = contextsQuery.data ?? [];
    if(list.length === 0) {
      return;
    }

    try {
      let makerNode = '';
      for(const context of list) {
        const mainNodeId = await nodeMainNodeId(context.node_id);
        if(mainNodeId.node_id === channel.counterparty_node_id) {
          // Here, context.node_id is container name
          makerNode = context.node_id;
          break;
        }
      }
      // Fetch maker policy by its api_base_url
      if(makerNode) {
        const policy = await nodeRfqMakerPolicy(makerNode);
        setMakerPolicy(policy);
      }
    } catch(e) {}
  }

  const calculatePrice = () => {
    if(!makerPolicy || !selectedContract) {
      return '-';
    }

    const policy = makerPolicy.policy?.asset_rates;
    if(!policy) {
      return '-';
    }

    const config = policy[selectedContract.contract_id];
    if(!config || !config.sell_msat) {
      return '-';
    }

    const rate = 1 / (Number(config.sell_msat) / 1000);

    return `1 sat = ${rate} ${selectedContract?.ticker ?? ''}`;
  }

  const changeRgbAmount = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setRgbAssetAmount(v);
  }

  const changeChannel = (channel: ChannelDetailsExtendedDto) => {
    setSelectedChannel(channel);
    queryContextInfo(channel);
  }

  const changeInvoice = async (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const v = e.target.value;
    setReceiverInvoice(v);
    if(!v) {
      setDecodedInvoice(null);
      return;
    }

    if(!activeNodeId) {
      return;
    }

    const decodeRes = await bolt11DecodeMutation.mutateAsync({
      nodeId: activeNodeId,
      request: { invoice: v }
    });
    setDecodedInvoice(decodeRes);
  }

  const next = async () => {
    if(!activeNodeId || !decodedInvoice) {
      return;
    }

    if(rgbAssetAmount.includes('.')) {
      toast.error("Invalid asset amount");
      return;
    }

    try {
      setLoading(true);

      // 1. Prepare sell
      const precision = selectedContract?.precision ?? 0;
      const assetAmount = BigInt(rgbAssetAmount.trim()) * BigInt(10 ** precision);
      const prepareRes = await nodeRfqSellPrepareMutation.mutateAsync({
        nodeId: activeNodeId,
        request: {
          "maker": selectedChannel?.counterparty_node_id ?? "",
          "asset_id": selectedContract?.contract_id ?? "",
          "channel_id": selectedChannel?.channel_id ?? "",
          "max_rgb_amount": assetAmount.toString(),
          "max_carrier_msat": "5000000",
          "invoice": receiverInvoice
        },
      });

      const executionId = prepareRes.execution_id;

      // 2. Calculate asset amount
      await nodeRfqSellQuoteMutation.mutateAsync({
        nodeId: activeNodeId,
        executionId: executionId
      });

      // 3. Poll quote detail
      let terms: RfqTermsDto | null = null;
      let error = '';
      for(let i = 0; i < 8; i++) {
        await sleep(4000);
        const res = await nodeRfqExecution(activeNodeId, executionId);

        // Check for failure in the execution response
        if(res.last_failure) {
          error = res.last_failure.detail;
          break;
        }

        if(res.terms) {
          terms = res.terms;
          break;
        }
      }

      if(!terms) {
        throw new Error(error || "Failed to get quote details");
      }

      // 4. Show quote details
      setQuoteTerms(terms);
      setCurrentExecutionId(executionId);
      setShowConfirm(true);
    
    } catch(e) {
      toast.error(errorToText(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Field>
        <FieldLabel>Select Maker Channel</FieldLabel>
        <MakerChannelSelect
          onChange={changeChannel}
        />
      </Field>
      <Field>
        <FieldLabel>Receiver Invoice</FieldLabel>
        <Textarea
          className="bg-background-4 rounded-2xl"
          value={receiverInvoice}
          onChange={changeInvoice}
        />
        {
          decodedInvoice ? (
            <div className="px-4 py-3 bg-background-3 rounded-3xl">
              <Row
                label="Invoice Amount"
                value={formatNumber(decodedInvoice.amount_msat ?? '0', 3) + " sats"}
              />
            </div>
          ) : null
        }
      </Field>
      <Field>
        <FieldLabel>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-2 text-secondary-foreground">
                <span>Max Sell Asset</span>
                <IconHelp />
              </div>
            </TooltipTrigger>
            <TooltipContent align="start" className="w-[250px]">
              <p>The specific quantity of assets is calculated based on the invoice amount.</p>
            </TooltipContent>
          </Tooltip>
        </FieldLabel>
        <MakerAssetSelect
          contracts={contracts}
          selectedAssetId={selectedContract?.contract_id ?? ""}
          onChange={(contract) => setSelectedContract(contract)}
        />
        <Input
          className="bg-background-4"
          placeholder="Amount"
          slot={<span>{selectedContract?.ticker}</span>}
          value={rgbAssetAmount}
          onChange={changeRgbAmount}
        />
        {
          selectedChannel && selectedContract ? (
            <div className="px-4 py-3 bg-background-3 rounded-3xl">
              <Row
                label="Rate"
                value={calculatePrice()}
              />
            </div>
          ) : null
        }
      </Field>

      <Button
        variant="white"
        size="lg"
        className="w-full rounded-full"
        loading={loading}
        disabled={!selectedChannel || !receiverInvoice|| loading}
        onClick={next}
      >Next</Button>

      {showConfirm && quoteTerms ? (
        <SellDialog
          executionId={currentExecutionId}
          quoteTerms={quoteTerms}
          assetName={selectedContract?.ticker ?? ""}
          assetPrecision={selectedContract?.precision ?? 0}
          onClose={() => setShowConfirm(false)}
        />
      ) : null}
    </>
  )
}
