import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  useNodeRgbContractsQuery,
} from "@/app/queries";
import { useNavigate } from "react-router-dom";
import { Content } from "@/app/components/ContentWrapper";
import IconPlus from "@/app/icons/IconPlus";
import PageHeader from "@/app/components/PageHeader";
import { useContextStore } from "@/app/stores/contextStore";
import IconRefresh from "@/app/icons/refresh";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import IconBuy from "@/app/icons/buy";
import IconSettings from "@/app/icons/settings";
import { Channels } from "./components/Channels";
import { Settling } from "./components/Settling";
import { Extension } from "./components/Extension";

type Pages = 'Channels' | 'Settling'
export default function ChannelsPage() {
  const nav = useNavigate()
  const [loading, setLoading] = useState<boolean>(false);
  const [tab, setTab] = useState<Pages>('Channels');

  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const rgbContractsQuery = useNodeRgbContractsQuery(activeNodeId, {
    enabled: false,
  });

  const refreshList = () => {
    let t = setTimeout(() => {
      setLoading(false);
      clearTimeout(t);
    }, 2000);

    globalThis.dispatchEvent(new Event("user:refresh_channels"))

    setLoading(true);
  }

  useEffect(() => {
    if(!activeNodeId) return;
    rgbContractsQuery.refetch();
  }, [activeNodeId])

  const renderList = () => {
    const contracts = rgbContractsQuery.data?.contracts ?? [];

    return (
      <Content className="mt-0 px-2 py-3">
        {renderTabs()}
        <div className="mt-3">
          {
            tab === 'Channels'
              ? <Channels contracts={contracts} />
              : <Settling contracts={contracts} />
          }
        </div>
      </Content>
    )
  }

  const changeTab = (value: Pages) => {
    setTab(value);
  }

  const renderTabs = () => {
    return (
      <div className="flex">
        <Tabs value={tab} onValueChange={changeTab as any}>
          <TabsList className="h-10 flex items-center justify-start w-auto rounded-full bg-background gap-1">
            <TabsTrigger
              className="h-8 px-4 rounded-full text-base"
              value="Channels"
            >
              Channels
            </TabsTrigger>
            <TabsTrigger
              className="h-8 px-4 rounded-full text-base"
              value="Settling"
            >
              Settling
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
    )
  }

  const lspSettings = () => {
    nav('/dashboard/channels/lsp-settings')
  }
  const makerSettings = () => {
    nav('/dashboard/channels/maker-settings')
  }

  if (!activeNodeId) {
    return null
  }

  return (
    <>
      <PageHeader
        title="Channels"
        action={
          <div className="flex gap-3">
            <Button
              variant="ghost"
              className="rounded-full"
              size="icon"
              disabled={loading}
              onClick={refreshList}
            >
              <IconRefresh
                width={16}
                height={16}
                className={
                  loading ? "animate-spin" : ""
                }
              />
            </Button>
            {
              currentContext.is_lsp ? (
                <Button
                  variant="destructive"
                  className="w-[150px] rounded-full"
                  onClick={lspSettings}
                >
                  <IconSettings style={{width: '20px', height: '20px'}} />
                  <span>LSP Settings</span>
                </Button>
              ) : null
            }
            {
              currentContext.is_maker ? (
                <Button
                  variant="destructive"
                  className="w-[150px] rounded-full"
                  onClick={makerSettings}
                >
                  <IconSettings style={{width: '20px', height: '20px'}} />
                  <span>Maker Settings</span>
                </Button>
              ) : null
            }
            {
              (currentContext?.is_lsp || currentContext.is_maker) ? null : (
                <>
                  <Button
                    variant="destructive"
                    className="rounded-full"
                    onClick={() => nav('/dashboard/channels/buy')}
                  >
                    <IconBuy style={{width: '20px', height: '20px'}} />
                    <span>LSPS1 Channel</span>
                  </Button>
                  <Button
                    variant="destructive"
                    className="rounded-full"
                    onClick={() => nav('/dashboard/channels/buy-lsps2')}
                  >
                    <IconBuy style={{width: '20px', height: '20px'}} />
                    <span>LSPS2 Channel</span>
                  </Button>
                  <Button
                    variant="destructive"
                    className="rounded-full"
                    onClick={() => nav('/dashboard/channels/rfq')}
                  >
                    <IconBuy style={{width: '20px', height: '20px'}} />
                    <span>RFQ</span>
                  </Button>
                </>
              )
            }
            <Button
              variant="white"
              className="w-[150px] rounded-full"
              onClick={() => nav('/dashboard/channels/open')}
            >
              <IconPlus style={{width: '20px', height: '20px'}} />
              <span>Open Channel</span>
            </Button>
          </div>
        }
      />

      {/* Channel detail */}
      {renderList()}
    </>
  );
}
