export function exportCSV<T extends Record<string, any>>(filename: string, rows: T[]) {
  if (!rows?.length) return;

  // Collect all keys across rows (stable order by first row, then fill any extras)
  const headers = Array.from(
    rows.reduce<Set<string>>((set, r) => {
      Object.keys(r).forEach((k) => set.add(k));
      return set;
    }, new Set(Object.keys(rows[0])))
  );

  const escape = (val: unknown) => {
    const s = String(val ?? "");
    // Wrap in quotes if it contains comma, quote, or newline
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const lines = [
    headers.join(","), // header row
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(",")),
  ].join("\n");

  const blob = new Blob([lines], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
