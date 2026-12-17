import Empty from "@/app/components/Empty";
import IconPlus from "@/app/icons/IconPlus";
import { useNodeCurrentLspPricing } from "@/app/queries/lsp";
import { useContextStore } from "@/app/stores/contextStore";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { errorToText } from "@/lib/errorToText";
import { formatNumber } from "@/lib/number";
import { LspPricing } from "@/lib/sdk/types";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import AddDialog from "./AddDialog";

export function AssetSettings() {
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;
  const [showDialog, setShowDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<LspPricing | null>(null);
  const [editingAssetId, setEditingAssetId] = useState<string>("");

  const pricingQuery = useNodeCurrentLspPricing(activeNodeId, {
    enabled: false
  });

  const initForm = async () => {
    if(!activeNodeId) return;
    try {
      setLoading(true);
      const pricing = await pricingQuery.refetch();
      if(pricing.data) {
        setData(pricing.data);
      }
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
    const list = data?.assets || [];

    if(!loading && list.length === 0) {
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
              <TableHead>ASSET</TableHead>
              <TableHead>UNIT PRICE SAT</TableHead>
              <TableHead>RENT PPM PER YEAR</TableHead>
              <TableHead>MIN LSP ASSET BALANCE</TableHead>
              <TableHead>MAX LSP ASSET BALANCE</TableHead>
              {/* <TableHead>MAX CLIENT ASSET BALANCE</TableHead> */}
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((v) => {
                return (
                  <TableRow
                    key={v.asset_id}
                    className="h-14 cursor-pointer"
                    onClick={() => {
                      setEditingAssetId(v.asset_id);
                      setShowDialog(true);
                    }}
                  >
                    <TableCell>
                      {v.ticker}
                    </TableCell>
                    <TableCell>
                      {v.asset_unit_price_sat}
                    </TableCell>
                    <TableCell>
                      {v.asset_rent_ppm_per_year}
                    </TableCell>
                    <TableCell>
                      {formatNumber(v.min_lsp_asset_balance, v.precision)}
                    </TableCell>
                    <TableCell>
                      {formatNumber(v.max_lsp_asset_balance, v.precision)}
                    </TableCell>
                    {/* <TableCell>
                      {v.max_client_asset_balance}
                    </TableCell> */}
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
        showDialog && data !== null ? (
          <AddDialog
            data={data}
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