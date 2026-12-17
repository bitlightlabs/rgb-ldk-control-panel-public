import { useNodeLsps2OptionsUpdateMutation } from "@/app/mutations/lsp";
import { useNodeLsps2OptionsQuery } from "@/app/queries/lsp";
import { useContextStore } from "@/app/stores/contextStore";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errorToText } from "@/lib/errorToText";
import { Lsps2OptionsResponse } from "@/lib/sdk/generated-types";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function LSPS2Settings() {
  const [accept_new_channels, setAcceptNewChannels] = useState('');
  const [channel_opening_fee_ppm, setChannelOpeningFeePpm] = useState('');
  const [min_channel_opening_fee_msat, setMinChannelOpeningFeeMsat] = useState('');
  const [min_payment_size_msat, setMinPaymentSizeMsat] = useState('');
  const [max_payment_size_msat, setMaxPaymentSizeMsat] = useState('');
  const [oldOptions, setOldOptions] = useState<Lsps2OptionsResponse | null>(null);

  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const optionsQuery = useNodeLsps2OptionsQuery(activeNodeId, {
    enabled: false
  });
  const optionsUpdate = useNodeLsps2OptionsUpdateMutation();

  const initForm = async () => {
    if(!activeNodeId) {
      return;
    }
    try {
      const result = await optionsQuery.refetch();
      const data = result.data;
      setAcceptNewChannels(data?.accept_new_channels ? '1' : '0');
      setOldOptions(data || null);
      setChannelOpeningFeePpm(BigInt(data?.channel_opening_fee_ppm ?? '0').toString() ?? '');
      setMinChannelOpeningFeeMsat(data?.min_channel_opening_fee_msat ?? '');
      setMinPaymentSizeMsat(data?.min_payment_size_msat ?? '');
      setMaxPaymentSizeMsat(data?.max_payment_size_msat ?? '');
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
        ...oldOptions,
        accept_new_channels: accept_new_channels === '1',
        channel_opening_fee_ppm: Number(channel_opening_fee_ppm),
        min_channel_opening_fee_msat: min_channel_opening_fee_msat,
        min_payment_size_msat: min_payment_size_msat,
        max_payment_size_msat: max_payment_size_msat
      };
      // @ts-expect-error unused var
      delete payload.advertise_service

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
      <Field className="w-full">
        <FieldLabel>Accept New Channels</FieldLabel>
        <Select value={accept_new_channels} onValueChange={setAcceptNewChannels}>
          <SelectTrigger className="bg-background-4">
            <SelectValue placeholder="Select an option" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">Yes</SelectItem>
            <SelectItem value="0">No</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <div className="flex gap-5">
        <Field>
          <FieldLabel>Min Payment Size Msat</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="10000000"
            value={min_payment_size_msat}
            onChange={(e) => setMinPaymentSizeMsat(e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>Max Payment Size Msat</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="1000000000"
            value={max_payment_size_msat}
            onChange={(e) => setMaxPaymentSizeMsat(e.target.value)}
          />
        </Field>
      </div>
      <div className="flex gap-5">
        <Field>
          <FieldLabel>Channel Opening Fee Ppm</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="10000"
            value={channel_opening_fee_ppm}
            onChange={(e) => setChannelOpeningFeePpm(e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>Min Channel Opening Fee Msat</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="2000000"
            value={min_channel_opening_fee_msat}
            onChange={(e) => setMinChannelOpeningFeeMsat(e.target.value)}
          />
        </Field>
      </div>
      <Button
        type="button"
        size="lg"
        variant="white"
        className="w-full rounded-full"
        disabled={
          !channel_opening_fee_ppm ||
          !min_channel_opening_fee_msat ||
          !min_payment_size_msat ||
          !max_payment_size_msat
        }
        onClick={update}
      >Save</Button>
    </>
  )
}