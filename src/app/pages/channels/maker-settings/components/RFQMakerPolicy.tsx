import { useNodeRfqMakerPolicyUpdateMutation } from "@/app/mutations/rfq";
import { useNodeRfqMakerPolicyQuery } from "@/app/queries/rfq";
import { useContextStore } from "@/app/stores/contextStore";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorToText } from "@/lib/errorToText";
import type { RfqMakerPolicyDto } from "@/lib/sdk/generated-types";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function RFQMakerSettings() {
  const [carrier_msat, setCarrierMsat] = useState('');
  const [execution_window_ms, setExecutionWindowMs] = useState('');
  const [final_cltv_delta, setFinalCltvDelta] = useState('');
  const [height_margin, setHeightMargin] = useState('');
  const [maker_cltv_delta, setMakerCltvDelta] = useState('');
  const [quote_ttl_ms, setQuoteTtlMs] = useState('');
  const [oldOptions, setOldOptions] = useState<RfqMakerPolicyDto | null>(null);

  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const optionsQuery = useNodeRfqMakerPolicyQuery(activeNodeId, {
    enabled: false
  });
  const optionsUpdate = useNodeRfqMakerPolicyUpdateMutation();

  const initForm = async () => {
    if(!activeNodeId) {
      return;
    }
    try {
      const result = await optionsQuery.refetch();
      const data = result.data;
      const policy = data?.policy
      if(!policy) {
        return;
      }

      setCarrierMsat(policy?.carrier_msat ?? '');
      setExecutionWindowMs(policy?.execution_window_ms ?? '');
      setFinalCltvDelta(policy?.final_cltv_delta ? BigInt(policy.final_cltv_delta).toString() : '');
      setHeightMargin(policy?.height_margin ? BigInt(policy.height_margin).toString() : '');
      setMakerCltvDelta(policy?.maker_cltv_delta ? BigInt(policy.maker_cltv_delta).toString() : '');
      setQuoteTtlMs(policy?.quote_ttl_ms ?? '');
      
      setOldOptions(policy)
    } catch(e) {
      toast.error(errorToText(e));
    }
  }

  useEffect(() => {
    initForm();
  }, [activeNodeId])

  const update = async () => {
    if(!activeNodeId || !oldOptions) {
      return;
    }
    try {
      const payload = {
        // enabled: enable === '1',
        policy: {
          asset_rates: oldOptions.asset_rates || {},
          carrier_msat: carrier_msat,
          execution_window_ms: execution_window_ms,
          final_cltv_delta: Number(final_cltv_delta),
          height_margin: Number(height_margin),
          maker_cltv_delta: Number(maker_cltv_delta),
          quote_ttl_ms: quote_ttl_ms,
        }
      };

      await optionsUpdate.mutateAsync({
        nodeId: activeNodeId,
        request: payload
      });

      toast.success('Updated successfully');
    } catch(e) {
      toast.error(errorToText(e));
    }
  }

  return (
    <>
      <div className="flex gap-5">
        <Field>
          <FieldLabel>Carrier Msat</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="10000"
            value={carrier_msat}
            onChange={(e) => setCarrierMsat(e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>Execution Window Ms</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="2000000"
            value={execution_window_ms}
            onChange={(e) => setExecutionWindowMs(e.target.value)}
          />
        </Field>
      </div>
      <div className="flex gap-5">
        <Field>
          <FieldLabel>Final Cltv Delta</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="10000"
            value={final_cltv_delta}
            onChange={(e) => setFinalCltvDelta(e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>Height Margin</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="2000000"
            value={height_margin}
            onChange={(e) => setHeightMargin(e.target.value)}
          />
        </Field>
      </div>

      <div className="flex gap-5">
        <Field>
          <FieldLabel>Maker Cltv Delta</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="10000"
            value={maker_cltv_delta}
            onChange={(e) => setMakerCltvDelta(e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>Quote Ttl Ms</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="2000000"
            value={quote_ttl_ms}
            onChange={(e) => setQuoteTtlMs(e.target.value)}
          />
        </Field>
      </div>

      <Button
        type="button"
        size="lg"
        variant="white"
        className="w-full rounded-full"
        onClick={update}
      >Save</Button>
    </>
  )
}