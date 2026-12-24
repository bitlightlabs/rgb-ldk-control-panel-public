import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useState } from "react"
import { errorToText } from "@/lib/errorToText"
import { useRgbContractImportBundleMutation } from "@/app/mutations"
import { toast } from "sonner"
import { open } from "@tauri-apps/plugin-dialog"
import { readFile } from "@tauri-apps/plugin-fs"
import { uint8ArrayToBase64 } from "@/lib/utils"

interface IProps {
  activeNodeId: string
  onClose: () => void
  onSuccess: () => void
}

export default function ImportLocalContract(props: IProps) {
  const [posting, setPosting] = useState(false)
  const [contractId, setContractId] = useState("")
  const [filePath, setFilePath] = useState<string>("")
  const importMutation = useRgbContractImportBundleMutation()

  const selectFile = async () => {
    const selected = await open({
      multiple: false,
    })
    if (selected) {
      setFilePath(selected)
    }
  }

  const upload = async () => {
    if (!contractId || !props.activeNodeId || !filePath) {
      return
    }

    try {
      setPosting(true)
      // Read file
      const fileContents = await readFile(filePath)
      const base64 = uint8ArrayToBase64(fileContents)
      // Import asset
      await importMutation.mutateAsync({
        nodeId: props.activeNodeId,
        contractId,
        archiveBase64: base64,
      })

      props.onClose()
      props.onSuccess()
    } catch (e) {
      toast.error(errorToText(e))
    } finally {
      setPosting(false)
    }
  }

  return (
    <Dialog open onOpenChange={() => props.onClose()}>
      <DialogContent>
        <form className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Import Contract</DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-2">
            <label className="block">Contract ID</label>
            <Input type="text" id="contractId" onChange={e => setContractId(e.target.value)} />
          </div>
          <div className="mt-3 flex flex-col gap-2">
            <label className="block">Contract File</label>
            {filePath ? (
              <span>{filePath}</span>
            ) : (
              <Button type="button" size="sm" variant="secondary" onClick={selectFile}>
                Select file
              </Button>
            )}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="button" disabled={posting} onClick={upload}>
              {posting ? "Importing..." : "Import"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
