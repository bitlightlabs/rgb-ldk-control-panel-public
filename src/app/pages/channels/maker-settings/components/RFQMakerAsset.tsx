import AssetSelect from "@/app/components/AssetSelect";
import Empty from "@/app/components/Empty";
import IconPlus from "@/app/icons/IconPlus";
import { useNodeRfqMakerPolicyUpdateMutation } from "@/app/mutations/rfq";
import { useNodeRfqMakerPolicyQuery } from "@/app/queries/rfq";
import { useContextStore } from "@/app/stores/contextStore";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { errorToText } from "@/lib/errorToText";
import { RfqMakerPolicyDto, RgbContractDto } from "@/lib/sdk/generated-types";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function RFQMakerAsset() {
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;
  const [showDialog, setShowDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editingAssetId, setEditingAssetId] = useState<string>("");
  const [oldOptions, setOldOptions] = useState<RfqMakerPolicyDto | null>(null);

  const optionsQuery = useNodeRfqMakerPolicyQuery(activeNodeId, {
    enabled: false
  });

  const initForm = async () => {
    if(!activeNodeId) return;
    try {
      setLoading(true);
      const result = await optionsQuery.refetch();
      
      const data = result.data;
      const policy = data?.policy
      if(!policy) {
        return;
      }
      setOldOptions(policy)
    } catch(e) {
      toast.error(errorToText(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    initForm();
  }, [activeNodeId])

  const add = () => {
    setShowDialog(true);
  }

  const renderContent = () => {
    const obj = oldOptions?.asset_rates || {};

    if(!loading && Object.keys(obj).length === 0) {
      return (
        <div className="h-[200px] flex items-center justify-center">
          <Empty
            title="No assets"
            subTitle="There are no assets available."
            action={
              <Button
                type="button"
                size="lg"
                variant="destructive"
                className="rounded-full"
                onClick={add}
              >
                <IconPlus style={{width: '20px', height: '20px'}} />
                <span>Add Asset</span>
              </Button>
            }
          />
        </div>
      )
    }

    return (
      <>
        <Table style={{minWidth: 'max-content'}}>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>PRECISION</TableHead>
              <TableHead>BUY MSATS</TableHead>
              <TableHead>SELL MSATS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Object.entries(obj).map((arr) => {
                return (
                  <TableRow
                    key={arr[0]}
                    className="h-14 cursor-pointer"
                    onClick={() => {
                      setEditingAssetId(arr[0]);
                      setShowDialog(true);
                    }}
                  >
                    <TableCell>{Math.log10(Number(arr[1].base_rgb_units))}</TableCell>
                    <TableCell>{arr[1].buy_msat}</TableCell>
                    <TableCell>{arr[1].sell_msat}</TableCell>
                  </TableRow>
                )
            })}
          </TableBody>
        </Table>

        <Button
          type="button"
          size="lg"
          variant="destructive"
          className="w-full rounded-full"
          onClick={add}
        >Add Asset</Button>
      </>
    )
  }

  return (
    <>
      {renderContent()}

      {
        showDialog && oldOptions ? (
          <AddDialog
            oldData={oldOptions}
            editingAssetId={editingAssetId}
            onClose={() => {
              setShowDialog(false)
              setEditingAssetId("");
            }}
            onSuccess={() => initForm()}
          />
        ) : null
      }
    </>
  )
}

interface IProps {
  oldData: RfqMakerPolicyDto
  editingAssetId?: string;
  onClose: () => void;
  onSuccess: () => void;
}
function AddDialog(props: IProps) {
  const optionsUpdate = useNodeRfqMakerPolicyUpdateMutation();
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const [loading, setLoading] = useState(false);
  const [selectedContract, setSelectedContract] = useState<Pick<RgbContractDto, 'contract_id' | 'ticker' | 'precision'> | null>(null);
  const [buy_msat, setBuyMsatPerRgbUnit] = useState<string>("");
  const [sell_msat, setSellMsatPerRgbUnit] = useState<string>("");

  const edit = async () => {
    if(!selectedContract || !activeNodeId) {
      return;
    }

    try {
      setLoading(true);
      const precision = selectedContract.precision ?? 0;
      const assetRates = props.oldData.asset_rates || {};
      for(const k in assetRates) {
        if(k === props.editingAssetId) {
          assetRates[k] = {
            base_rgb_units: (BigInt(10) ** BigInt(precision)).toString(),
            buy_msat,
            sell_msat
          };
          break;
        }
      }

      const payload = {
        policy: {
          ...props.oldData,
          asset_rates: assetRates,
        }
      };

      await optionsUpdate.mutateAsync({
        nodeId: activeNodeId,
        request: payload
      });

      toast.success('Updated successfully');
      props.onClose();
      props.onSuccess();

    } catch(e) {
      toast.error(errorToText(e))
    } finally {
      setLoading(false);
    }
  }

  const add = async () => {
    if(!selectedContract || !activeNodeId) {
      return;
    }

    try {
      setLoading(true);
      const oldData = props.oldData;

      const precision = selectedContract.precision ?? 0;
      const oldAssetConfig = oldData.asset_rates || {};
      oldAssetConfig[selectedContract.contract_id] = {
        base_rgb_units: (BigInt(10) ** BigInt(precision)).toString(),
        buy_msat,
        sell_msat
      };

      const payload = {
        policy: {
          ...oldData,
          asset_rates: oldAssetConfig,
        }
      };

      await optionsUpdate.mutateAsync({
        nodeId: activeNodeId,
        request: payload
      });

      toast.success('Updated successfully');
      props.onClose();
      props.onSuccess();
    } catch (e) {
      toast.error(errorToText(e))
    } finally {
      setLoading(false);
    }
  }

  const save = () => {
    if(props.editingAssetId) {
      edit();
    } else {
      add();
    }
  }

  const initEdit = () => {
    if(!props.editingAssetId) {
      return
    }

    const assetRates = props.oldData.asset_rates || {};

    let find = null;
    for(const k in assetRates) {
      if(k === props.editingAssetId) {
        find = assetRates[k];
        break;
      }
    }
    if(!find) {
      return
    }

    setBuyMsatPerRgbUnit(find.buy_msat ?? '');
    setSellMsatPerRgbUnit(find.sell_msat ?? '');
    setSelectedContract({
      precision: find.base_rgb_units ? Math.log10(Number(find.base_rgb_units)) : 0,
      contract_id: props.editingAssetId,
    });
  }

  useEffect(() => {
    initEdit()
  }, [])

  return (
    <Dialog open onOpenChange={props.onClose}>
      <DialogContent className="w-[560px]">
        <DialogHeader>
          <DialogTitle>Add Asset</DialogTitle>
        </DialogHeader>

        <Field>
          <FieldLabel>Asset</FieldLabel>
          <AssetSelect
            selectedContractId={selectedContract?.contract_id ?? ""}
            onChange={setSelectedContract}
          />
        </Field>
        {/* <Field>
          <FieldLabel>Precision</FieldLabel>
          <Input
            className="bg-background-4"
            placeholder="1"
            value={precision}
            onChange={(e) => setPrecision(e.target.value)}
          />
        </Field> */}
        <Field>
          <FieldLabel>Buy Price</FieldLabel>
          <Input
            className="bg-background-4"
            slot="msat"
            placeholder="1000000"
            value={buy_msat}
            onChange={(e) => setBuyMsatPerRgbUnit(e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>Sell Price</FieldLabel>
          <Input
            className="bg-background-4"
            slot="msat"
            placeholder="1000000"
            value={sell_msat}
            onChange={(e) => setSellMsatPerRgbUnit(e.target.value)}
          />
        </Field>

        <div className="flex items-center gap-3">
          <Button
            variant="destructive"
            size="lg"
            className="w-full rounded-full"
            onClick={props.onClose}
          >Cancel</Button>

          <Button
            variant="white"
            size="lg"
            className="w-full rounded-full"
            disabled={loading}
            onClick={save}
          >{props.editingAssetId ? 'Edit' : 'Add'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}