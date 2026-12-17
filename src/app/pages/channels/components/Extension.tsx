import { useContextStore } from "@/app/stores/contextStore";
// import { nodeLsps7Channels } from "@/lib/commands";
import { errorToText } from "@/lib/errorToText";
import { useEffect } from "react";
import { toast } from "sonner";

export function Extension() {
  const currentContext = useContextStore((s) => s.currentContext);
  const activeNodeId = currentContext?.node_id;

  const loadList = async () => {
    try {
    } catch(e) {
      toast.error(errorToText(e));
    }
  }

  useEffect(() => {
    loadList();
  }, [])

  return (
    <></>
  )
}
