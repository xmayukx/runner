export type Folder = { id: string; name: string };

type Raw = { id?: string | null; name?: string | null; parents?: string[] | null };

/** "Invoices / 2026" instead of two folders both called "2026". */
export function folderPaths(raw: Raw[]): Folder[] {
  const byId = new Map(raw.filter((f) => f.id).map((f) => [f.id!, f]));
  return [...byId.values()]
    .map((folder) => {
      const names: string[] = [];
      const seen = new Set<string>();
      for (let at: Raw | undefined = folder; at && !seen.has(at.id!); at = byId.get(at.parents?.[0] ?? "")) {
        seen.add(at.id!);
        names.unshift(at.name ?? "Untitled");
      }
      return { id: folder.id!, name: names.join(" / ") };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
