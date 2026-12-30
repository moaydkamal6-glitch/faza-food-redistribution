"use client"

import { Toaster } from "sonner"
import { useLanguage } from "@/lib/i18n"

export function AppToaster() {
  const { dir } = useLanguage()

  return (
    <Toaster
      dir={dir}
      position="top-center"
      richColors
      closeButton
      toastOptions={{
        style: {
          fontFamily: "var(--font-cairo), var(--font-inter), system-ui, sans-serif",
          borderRadius: "0.875rem",
        },
      }}
    />
  )
}