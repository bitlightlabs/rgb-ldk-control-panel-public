import { Content, ContentHeader, ContentWrapper } from "@/app/components/ContentWrapper";
import IconSuccess from "@/app/icons/success";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { errorToText } from "@/lib/errorToText";
import { nodeRfqExecution } from "@/lib/commands";
import { useContextStore } from "@/app/stores/contextStore";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";

export default function SellDone() {
  const nav = useNavigate();
  const [search] = useSearchParams();
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const timeRef = useRef(0);

  const executionId = search.get("execution_id");

  const checkOrder = async () => {
    if(!activeNodeId || !executionId) {
      return;
    }

    clearTimeout(timeRef.current);

    try {
      const res = await nodeRfqExecution(activeNodeId, executionId);
      if(res.phase === 'settled') {
        setLoading(false);
        return;
      }

      if(res.phase === 'failed' || res.phase === 'cancelled') {
        setLoading(false);
        setError(res.last_failure?.detail ?? 'Failed Or Cancelled');
        return;
      }

      timeRef.current = setTimeout(checkOrder, 4000) as unknown as number;
    } catch(e) {
      toast.error(errorToText(e));
    }
  }

  useEffect(() => {
    checkOrder();

    return () => clearTimeout(timeRef.current);
  }, [])

  return (
    <ContentWrapper className="mb-10">
      <ContentHeader title="Sell Assets" onBack={() => nav(-1)} />
      <Content className="space-y-8">
        <div className="flex h-[100px] justify-center items-center">
          {
            loading
              ? <Spinner className="w-16 h-16" />
              : ( error
                ? <span>{error}</span>
                : <IconSuccess style={{width: '64px', height: '64px'}} />
              )
          }    
        </div>
        <Button
          variant="destructive"
          size="lg"
          className="w-full rounded-full"
          onClick={() => nav(-1)}
        >
          Back
        </Button>
      </Content>
    </ContentWrapper>
  );
}
