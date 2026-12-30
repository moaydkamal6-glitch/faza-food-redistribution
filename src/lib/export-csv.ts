function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value)
  // Protect Excel users against CSV formula injection
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  const escaped = safe.replace(/"/g, '""')
  return `"${escaped}"`
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: unknown[][]
): void {
  const lines = [
    headers.map(sanitizeCsvCell).join(","),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(",")),
  ]

  // UTF-8 BOM ensures Arabic characters open cleanly in Microsoft Excel
  const csvContent = "\uFEFF" + lines.join("\r\n")
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)

  const link = document.createElement("a")
  link.href = url
  link.setAttribute("download", filename.endsWith(".csv") ? filename : `${filename}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}