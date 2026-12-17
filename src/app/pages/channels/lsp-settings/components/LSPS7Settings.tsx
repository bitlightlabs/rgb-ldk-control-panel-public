import { useNodeLsps7OptionsUpdateMutation } from "@/app/mutations/lsp";
import { useNodeLsps7OptionsQuery } from "@/app/queries/lsp";
import { useContextStore } from "@/app/stores/contextStore";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errorToText } from "@/lib/errorToText";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function LSPS7Settings() {
  const [loading, setLoading] = useState(false);
  const [accept_new_orders, setAcceptNewOrders] = useState(""); 
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const optionsQuery = useNodeLsps7OptionsQuery(activeNodeId, {
    enabled: false
  });
  const updateMutation = useNodeLsps7OptionsUpdateMutation(); 

  const initForm = async () => {
    if(!activeNodeId) {
      return;
    }
    try {
      const result = await optionsQuery.refetch();
      const data = result.data;
      setAcceptNewOrders(data?.accept_new_orders ? "1" : "0");
    } catch(e) {
      toast.error(errorToText(e));
    }
  }

  const update = async () => {
    if(!activeNodeId) {
      return;
    }
    try {
      setLoading(true);
      await updateMutation.mutateAsync({
        nodeId: activeNodeId,
        options: { accept_new_orders: accept_new_orders === "1" }
      });
      toast.success("Updated successfully");
    } catch(e) {
      toast.error(errorToText(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    initForm();
  }, [activeNodeId])

  return (
    <>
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

      <Button
        type="button"
        size="lg"
        variant="white"
        className="w-full rounded-full"
        disabled={loading}
        onClick={update}
      >Save</Button>
    </>
  )
}