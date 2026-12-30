"use client"

import { useEffect, useRef } from "react"
import { createClient } from "@/lib/supabase/client"

interface UseRealtimeSyncOptions {
  tables: string[]
  enabled?: boolean
  debounceMs?: number
  onChange: (table: string) => void
}

export function useRealtimeSync({
  tables,
  enabled = true,
  debounceMs = 450,
  onChange,
}: UseRealtimeSyncOptions) {
  const onChangeRef = useRef(onChange)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  const tablesKey = tables.join(",")

  useEffect(() => {
    if (!enabled || !tablesKey) return

    const supabase = createClient()
    const tableList = tablesKey.split(",").filter(Boolean)
    let timer: ReturnType<typeof setTimeout> | null = null
    let lastChangedTable = tableList[0] || ""

    const channelName = `faza-rt-${tableList.join("-")}-${Math.random()
      .toString(36)
      .slice(2, 8)}`

    const channel = supabase.channel(channelName)

    tableList.forEach((table) => {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        () => {
          lastChangedTable = table
          if (timer) clearTimeout(timer)
          timer = setTimeout(() => {
            onChangeRef.current(lastChangedTable)
          }, debounceMs)
        }
      )
    })

    channel.subscribe()

    return () => {
      if (timer) clearTimeout(timer)
      supabase.removeChannel(channel)
    }
  }, [enabled, tablesKey, debounceMs])
}