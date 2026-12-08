import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import AssetAvatar from "@/app/components/AssetAvatar";
import type { RgbContractDto } from "@/lib/sdk/generated-types";

interface IProps {
  selectedAssetId: string;
  onChange: (contract: RgbContractDto) => void;
  contracts: RgbContractDto[];
}
export default function MakerAssetSelect(props: IProps) {
  const { contracts } = props;

  const changeAsset = (assetId: string) => {
    const selected = contracts?.find((c) => c.contract_id === assetId);
    if (!selected) return;

    props.onChange(selected);
  };

  const find = contracts.find((c) => c.contract_id === props.selectedAssetId);

  return (
    <Select value={props.selectedAssetId} onValueChange={changeAsset}>
      <SelectTrigger className="bg-background-4">
        {
          find ? (
            <div className="h-7 flex gap-3 items-center">
              <AssetAvatar className="w-7 h-7" name={find.ticker ?? ""} />
              <span>{find.ticker}</span>
            </div>
          ) : (
            <span>Select Asset</span>
          )
        }
      </SelectTrigger>
      <SelectContent>
        {contracts.map((c) => (
          <SelectItem key={c.contract_id} value={c.contract_id}>
            <div className="h-7 flex gap-3 items-center">
              <AssetAvatar className="w-7 h-7" name={c.ticker ?? ""} />
              <span>{c.ticker}</span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
