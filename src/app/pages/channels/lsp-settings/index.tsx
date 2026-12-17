import { Content, ContentHeader, ContentWrapper } from "@/app/components/ContentWrapper";
import { useContextStore } from "@/app/stores/contextStore";
import { Tabs, TabsList } from "@/components/ui/tabs";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import TabsCustomerTrigger from "../buy-channel/components/TabTrigger";
import { useNodeRgbContractsQuery } from "@/app/queries/rgb";
import { LSPS2Orders } from "./components/LSPS2Orders";
import { LSPS2Settings } from "./components/LSPS2Settings";
import { LSPS1Orders } from "./components/LSPS1Orders";
import { LSPS1Settings } from "./components/LSPS1Settings";
import { BaseSettings } from "./components/BaseSettings";
import { AssetSettings } from "./components/AssetSettings";
import { LSPS7Settings } from "./components/LSPS7Settings";
import { LSPS7Orders } from "./components/LSPS7Orders";

export default function LspSettingsPage() {
  const nav = useNavigate()
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;
  const [type, setType] = useState<'Base' | 'LSPS1' | 'Assets' | 'LSPS1 Orders' | 'LSPS2' | 'LSPS2 Orders' | 'LSPS7' | 'LSPS7 Orders'>("Base");

  const rgbContractsQuery = useNodeRgbContractsQuery(activeNodeId, {
    enabled: !!activeNodeId
  });
  const contracts = rgbContractsQuery.data?.contracts || [];

  return (
    <ContentWrapper className="mb-10 w-full">
      <ContentHeader title="LSP Settings" onBack={() => nav(-1)} />
      <Content>
        <div className="space-y-8">
          <div className="overflow-x-auto">
            <Tabs value={type} onValueChange={setType as any}>
              <TabsList className="h-10 px-1 py-1 inline-flex bg-background gap-1 rounded-full">
                <TabsCustomerTrigger page="Base" />
                <TabsCustomerTrigger page="Assets" />
                <TabsCustomerTrigger page="LSPS1" />
                <TabsCustomerTrigger page="LSPS1 Orders" />
                <TabsCustomerTrigger page="LSPS2" />
                <TabsCustomerTrigger page="LSPS2 Orders" />
                <TabsCustomerTrigger page="LSPS7" />
                <TabsCustomerTrigger page="LSPS7 Orders" />
              </TabsList>
            </Tabs>
          </div>

          {
            type === "Base"
            ? <BaseSettings />
            : (type === 'LSPS1'
                ? <LSPS1Settings />
                : (type === 'Assets'
                    ? <AssetSettings />
                    : (type === 'LSPS1 Orders'
                        ? <LSPS1Orders contracts={contracts} />
                        : (
                          type === 'LSPS2'
                            ? <LSPS2Settings />
                            : (type === 'LSPS2 Orders'
                                ? <LSPS2Orders contracts={contracts} />
                                : type === 'LSPS7'
                                  ? <LSPS7Settings />
                                  : (type === 'LSPS7 Orders'
                                      ? <LSPS7Orders contracts={contracts} />
                                      : null
                                    )
                              )
                        )
                      )
                  )
              )
          }
        </div>
      </Content>
    </ContentWrapper>
  )
}
