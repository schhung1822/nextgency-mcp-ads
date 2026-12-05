"use client"

// Floating bulk-action bar content for the ad-account / Facebook Page tables: enable or disable every
// selected row in one request (DataTable `bulkActions`).
import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { connections as m } from "@/lib/i18n/vi/connections"

export function BulkToggleButtons<T extends { isEnabled: boolean }>({
  rows,
  clearSelection,
  onApply,
}: {
  rows: T[]
  clearSelection: () => void
  /** applies the change to `targets` (rows whose state actually changes); resolves true on success */
  onApply: (targets: T[], enabled: boolean) => Promise<boolean>
}) {
  const [running, setRunning] = React.useState<null | boolean>(null)

  const run = async (enabled: boolean) => {
    const targets = rows.filter((r) => r.isEnabled !== enabled)
    if (targets.length === 0) {
      toast.info(m.detail.bulkNoChange(enabled))
      clearSelection()
      return
    }
    setRunning(enabled)
    const ok = await onApply(targets, enabled)
    setRunning(null)
    if (ok) clearSelection()
  }

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        disabled={running !== null}
        onClick={() => void run(true)}
      >
        {running === true && <Spinner aria-hidden />}
        {m.detail.bulkEnable}
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={running !== null}
        onClick={() => void run(false)}
      >
        {running === false && <Spinner aria-hidden />}
        {m.detail.bulkDisable}
      </Button>
    </>
  )
}

/** Splits a bulk change into requests the server accepts (≤ 500 rows each). */
export function chunk<T>(list: T[], size = 500): T[][] {
  const out: T[][] = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}
