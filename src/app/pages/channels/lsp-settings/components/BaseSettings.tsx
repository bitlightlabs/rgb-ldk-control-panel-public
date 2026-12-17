import { useUpdateCurrentLspPricingMutation } from "@/app/mutations/lsp";
import { useNodeCurrentLspPricing } from "@/app/queries/lsp";
import { useContextStore } from "@/app/stores/contextStore";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorToText } from "@/lib/errorToText";
import { LspPricing } from "@/lib/sdk/types";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function BaseSettings() {
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;
  const [oldData, setOldData] = useState<LspPricing | null>(null);

  const [defaultBtcCapacityPpmPerYear, setDefaultBtcCapacityPpmPerYear] = useState<string>("");
  const [defaultOnchainCostSat, setDefaultOnchainCostSat] = useState<string>("");
  const [defaultMinFeeSat, setDefaultMinFeeSat] = useState<string>("");

  const updateMutation = useUpdateCurrentLspPricingMutation();
  const pricingQuery = useNodeCurrentLspPricing(activeNodeId, {
    enabled: false
  });

  const initForm = async () => {
    if(!activeNodeId) return;
    try {
      const pricing = await pricingQuery.refetch();
      if(pricing.data) {
        setOldData(pricing.data);
        const price = pricing.data.pricing;

        setDefaultBtcCapacityPpmPerYear(BigInt(price.btc_capacity_ppm_per_year || 0).toString());
        setDefaultOnchainCostSat(price.onchain_cost_sat);
        setDefaultMinFeeSat(price.min_fee_sat);
      }
    } catch(e) {
      toast.error(errorToText(e));
    }
  }

  useEffect(() => {
    initForm();
  }, [activeNodeId])

  const update = async () => {
    if(!activeNodeId) return;

    const payload = {
      assets: oldData?.assets || [],
      pricing: {
        btc_capacity_ppm_per_year: Number(defaultBtcCapacityPpmPerYear),
        onchain_cost_sat: defaultOnchainCostSat,
        min_fee_sat: defaultMinFeeSat,
      },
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

  return (
    <>
      <Field>
        <FieldLabel>Default BTC Capacity PPM Per Year</FieldLabel>
        <Input
          className="bg-background-4"
          placeholder="100000"
          value={defaultBtcCapacityPpmPerYear}
          onChange={(e) => setDefaultBtcCapacityPpmPerYear(e.currentTarget.value)}
        />
      </Field>
      <Field>
        <FieldLabel>Default Onchain Cost Sat</FieldLabel>
        <Input
          className="bg-background-4"
          placeholder="100000"
          value={defaultOnchainCostSat}
          onChange={(e) => setDefaultOnchainCostSat(e.currentTarget.value)}
        />
      </Field>
      <Field>
        <FieldLabel>Default Min Fee Sat</FieldLabel>
        <Input
          className="bg-background-4"
          placeholder="100000"
          value={defaultMinFeeSat}
          onChange={(e) => setDefaultMinFeeSat(e.currentTarget.value)}
        />
      </Field>

      <Button
        type="button"
        size="lg"
        variant="white"
        className="w-full rounded-full"
        disabled={!defaultBtcCapacityPpmPerYear
          || !defaultOnchainCostSat
          || !defaultMinFeeSat
          || updateMutation.isPending
        }
        onClick={update}
      >Save</Button>
    </>
  )
}