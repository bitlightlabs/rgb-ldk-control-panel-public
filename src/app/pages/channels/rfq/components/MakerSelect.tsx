import { useNodeLspQuery } from "@/app/queries/lsp";
import { useContextStore } from "@/app/stores/contextStore";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select";
import { LspConnectionInfo } from "@/lib/sdk/types";
import { useEffect, useState } from "react";

interface IProps {
  value?: LspConnectionInfo | null;
  onChange: (lsp: LspConnectionInfo) => void;
}
export default function MakerSelect(props: IProps) {
  const [selectedLsp, setSelectedLsp] = useState<LspConnectionInfo | null>(null);
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const makerQuery = useNodeLspQuery(activeNodeId, {
    enabled: !!activeNodeId,
  });
  
  const lsps = makerQuery.data?.lsps || []

  const changeMaker = (value: string) => {
    const selected = lsps.find((item) => item.pubkey === value);
    if(!selected) {
      return
    }

    setSelectedLsp(selected);
    props.onChange(selected);
  };

  useEffect(() => {
    if(props.value !== undefined) {
      setSelectedLsp(props.value);
    }
  }, [props.value]);

  return (
    <Select
      value={selectedLsp?.pubkey ?? ""}
      onValueChange={changeMaker}
    >
      <SelectTrigger className="bg-background-4">
        <span>{selectedLsp?.address ?? "Select A Maker"}</span>
      </SelectTrigger>
      <SelectContent>
        <SelectGroup className="space-y-2">
          <SelectLabel>Select Maker</SelectLabel>
          {lsps.map((item) => (
            <SelectItem className="h-14" value={item.pubkey} key={item.pubkey}>
              <div className="text-base leading-5">{item.address}</div>
              <div className="mt-1 text-2xs text-secondary-foreground flex gap-2 items-center">
                <span>{item.pubkey}</span>
              </div>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
