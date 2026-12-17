import { BITCOIN_MONTH_BLOCKS } from "@/app/config/constant";
import { useLspOptionsUpdateMutation } from "@/app/mutations/lsp";
import { useLspOptionsQuery } from "@/app/queries/lsp";
import { useContextStore } from "@/app/stores/contextStore";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errorToText } from "@/lib/errorToText";
import { LspOptions } from "@/lib/sdk/types";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function LSPS1Settings() {
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;
  const [oldData, setOldData] = useState<LspOptions | null>(null);

  const [accept_new_orders, setAcceptNewOrders] = useState<string>("");
  const [max_unpaid_orders_per_peer, setMaxUnpaidOrdersPerPeer] = useState<string>("");
  const [max_unpaid_orders_total, setMaxUnpaidOrdersTotal] = useState<string>("");

  const [min_channel_balance_sat, setMinChannelBalanceSat] = useState<string>("");
  const [max_channel_balance_sat, setMaxChannelBalanceSat] = useState<string>("");
  const [min_initial_lsp_balance_sat, setMinInitialLspBalanceSat] = useState<string>("");
  const [max_initial_lsp_balance_sat, setMaxInitialLspBalanceSat] = useState<string>("");
  const [min_initial_client_balance_sat, setMinInitialClientBalanceSat] = useState<string>("");
  const [max_initial_client_balance_sat, setMaxInitialClientBalanceSat] = useState<string>("");
  const [leaseMonths, setLeaseMonths] = useState<string>("");

  const updateMutation = useLspOptionsUpdateMutation();
  const optionsQuery = useLspOptionsQuery(activeNodeId, {
    enabled: false
  });

  const initForm = async () => {
    if(!activeNodeId) return;
    try {
      const res = await optionsQuery.refetch();
      if(res.data) {
        const service = res.data.service;
        const options = res.data.supported_options;
        const rentMonths = BigInt(options.max_channel_expiry_blocks || 0) / BigInt(BITCOIN_MONTH_BLOCKS);

        setOldData(res.data);
        setAcceptNewOrders(service.accept_new_orders ? "1" : "0");
        setMaxUnpaidOrdersPerPeer(service.max_unpaid_orders_per_peer?.toString() || "");
        setMaxUnpaidOrdersTotal(service.max_unpaid_orders_total?.toString() || "");

        setMinChannelBalanceSat(options.min_channel_balance_sat);
        setMaxChannelBalanceSat(options.max_channel_balance_sat);
        setMinInitialLspBalanceSat(options.min_initial_lsp_balance_sat);
        setMaxInitialLspBalanceSat(options.max_initial_lsp_balance_sat);
        setMinInitialClientBalanceSat(options.min_initial_client_balance_sat);
        setMaxInitialClientBalanceSat(options.max_initial_client_balance_sat);
        setLeaseMonths(rentMonths.toString())
      }
    } catch(e) {
      toast.error(errorToText(e));
    }
  }

  useEffect(() => {
    initForm();
  }, [activeNodeId])

  const update = async () => {
    if(!activeNodeId || !oldData) return;

    if(BigInt(min_channel_balance_sat) > BigInt(max_channel_balance_sat)) {
      toast.error("Invalid channel balance settings");
      return;
    }
    if(BigInt(min_initial_lsp_balance_sat) > BigInt(max_initial_lsp_balance_sat)) {
      toast.error("Invalid initial LSP balance settings");
      return;
    }
    if(BigInt(min_initial_client_balance_sat) > BigInt(max_initial_client_balance_sat)) {
      toast.error("Invalid initial client balance settings");
      return;
    }

    const expiryBlocks = (BigInt(leaseMonths) * BigInt(BITCOIN_MONTH_BLOCKS)).toString();
    const payload = {
      "service": {
        ...oldData.service,
        accept_new_orders: accept_new_orders === "1",
        max_unpaid_orders_per_peer: Number(max_unpaid_orders_per_peer),
        max_unpaid_orders_total: Number(max_unpaid_orders_total),
      },
      "supported_options": {
          "max_channel_balance_sat": max_channel_balance_sat,
          "max_channel_expiry_blocks": Number(expiryBlocks),
          "max_initial_client_balance_sat": max_initial_client_balance_sat,
          "max_initial_lsp_balance_sat": max_initial_lsp_balance_sat,
          "min_channel_balance_sat": min_channel_balance_sat,
          "min_funding_confirms_within_blocks": 6,
          "min_initial_client_balance_sat": min_initial_client_balance_sat,
          "min_initial_lsp_balance_sat": min_initial_lsp_balance_sat,
          "min_required_channel_confirmations": 0,
          "supports_zero_channel_reserve": false
      }
    };

    try {
      await updateMutation.mutateAsync({
        nodeId: activeNodeId,
        request: payload,
      });

      toast.success("Updated successfully");
    } catch(e) {
      toast.error(errorToText(e))
    }
  }

  const changeMinChannelBalance = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.currentTarget.value;
    setMinChannelBalanceSat(v);

    // if(min_initial_lsp_balance_sat) {
    //   const minClient = BigInt(v) - BigInt(min_initial_lsp_balance_sat);
    //   setMinInitialClientBalanceSat(minClient.toString());
    // }
  }
  const changeMaxChannelBalance = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.currentTarget.value;
    setMaxChannelBalanceSat(v);

    // if(max_initial_lsp_balance_sat) {
    //   const maxClient = BigInt(v) - BigInt(max_initial_lsp_balance_sat);
    //   setMaxInitialClientBalanceSat(maxClient.toString());
    // }
  }

  const changeMinInitialLspBalance = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.currentTarget.value;
    setMinInitialLspBalanceSat(v);

    // if(min_channel_balance_sat) {
    //   const minClient = BigInt(min_channel_balance_sat) - BigInt(v);
    //   setMinInitialClientBalanceSat(minClient.toString());
    // }
  }
  const changeMaxInitialLspBalance = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.currentTarget.value;
    setMaxInitialLspBalanceSat(v);

    // if(max_channel_balance_sat) {
    //   const maxClient = BigInt(max_channel_balance_sat) - BigInt(v);
    //   setMaxInitialClientBalanceSat(maxClient.toString());
    // }
  }

  return (
    <>
      <div className="flex gap-5">
        <Field className="w-full">
          <FieldLabel>Accept New Orders</FieldLabel>
          <Select value={accept_new_orders} onValueChange={setAcceptNewOrders}>
            <SelectTrigger className="bg-background-4">
              <SelectValue placeholder="Select an option" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Yes</SelectItem>
              <SelectItem value="0">No</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel>Maximum Lease Term</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="1"
            value={leaseMonths}
            onChange={(e) => setLeaseMonths(e.currentTarget.value)}
            slot={<span>months</span>}
          />
        </Field>
      </div>
      <div className="flex gap-5">
        <Field>
          <FieldLabel>Max Unpaid Orders Per Peer</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="5"
            value={max_unpaid_orders_per_peer}
            onChange={(e) => setMaxUnpaidOrdersPerPeer(e.currentTarget.value)}
          />
        </Field>
        <Field>
          <FieldLabel>Max Unpaid Orders Total</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="100"
            value={max_unpaid_orders_total}
            onChange={(e) => setMaxUnpaidOrdersTotal(e.currentTarget.value)}
          />
        </Field>
      </div>
      <div className="flex gap-5">
        <Field>
          <FieldLabel>Min Channel Balance Sat</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="100000"
            value={min_channel_balance_sat}
            onChange={changeMinChannelBalance}
          />
        </Field>
        <Field>
          <FieldLabel>Max Channel Balance Sat</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="10000000"
            value={max_channel_balance_sat}
            onChange={changeMaxChannelBalance}
          />
        </Field>
      </div>
      <div className="flex gap-5">
        <Field>
          <FieldLabel>Min Initial Lsp Balance Sat</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="100000"
            value={min_initial_lsp_balance_sat}
            onChange={changeMinInitialLspBalance}
          />
        </Field>
        <Field>
          <FieldLabel>Max Initial Lsp Balance Sat</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="10000000"
            value={max_initial_lsp_balance_sat}
            onChange={changeMaxInitialLspBalance}
          />
        </Field>
      </div>
      <div className="flex gap-5">
        <Field>
          <FieldLabel>Min Initial Client Balance Sat</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="0"
            value={min_initial_client_balance_sat}
            onChange={(e) => setMinInitialClientBalanceSat(e.currentTarget.value)}
          />
        </Field>
        <Field>
          <FieldLabel>Max Initial Client Balance Sat</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="0"
            value={max_initial_client_balance_sat}
            onChange={(e) => setMaxInitialClientBalanceSat(e.currentTarget.value)}
          />
        </Field>
      </div>

      <Button
        type="button"
        size="lg"
        variant="white"
        className="w-full rounded-full"
        disabled={
          updateMutation.isPending
          || !min_initial_lsp_balance_sat
          || !max_initial_lsp_balance_sat
          || !min_channel_balance_sat
          || !max_channel_balance_sat
        }
        onClick={update}
      >Save</Button>
    </>
  )
}