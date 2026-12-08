import { Content, ContentHeader, ContentWrapper } from "@/app/components/ContentWrapper";
import { Tabs, TabsList } from "@/components/ui/tabs";
import TabsCustomerTrigger from "../buy-channel/components/TabTrigger";
import { useNodeRgbContractsQuery } from "@/app/queries/rgb";
import { useNavigate } from "react-router-dom";
import { useContextStore } from "@/app/stores/contextStore";
import { useState } from "react";
import RFQMakerOrders from "./components/RFQMakerOrders";
import RFQMakerSettings from "./components/RFQMakerPolicy";
import RFQMakerAsset from "./components/RFQMakerAsset";

export default function MakerSettingsPage() {
  const nav = useNavigate()
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;
  const [type, setType] = useState<'Maker Orders' | 'Maker Settings' | 'Maker Asset Settings'>("Maker Orders");

  const rgbContractsQuery = useNodeRgbContractsQuery(activeNodeId, {
    enabled: !!activeNodeId
  });
  const contracts = rgbContractsQuery.data?.contracts || [];

  return (
    <ContentWrapper className="mb-10 w-full">
      <ContentHeader title="Maker Settings" onBack={() => nav(-1)} />
      <Content>
        <div className="space-y-8">
          <div className="overflow-x-auto">
            <Tabs value={type} onValueChange={setType as any}>
              <TabsList className="h-10 px-1 py-1 inline-flex bg-background gap-1 rounded-full">
                <TabsCustomerTrigger page="Maker Orders" />
                <TabsCustomerTrigger page="Maker Settings" />
                <TabsCustomerTrigger page="Maker Asset Settings" />
              </TabsList>
            </Tabs>
          </div>

          {
            type === "Maker Orders"
            ? <RFQMakerOrders contracts={contracts} />
            : (type === 'Maker Settings'
                ? <RFQMakerSettings />
                : (type === 'Maker Asset Settings'
                    ? <RFQMakerAsset />
                    : null
                  )
              )
          }
        </div>
      </Content>
    </ContentWrapper>
  )
}