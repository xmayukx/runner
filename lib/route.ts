/** Block types of a saved workflow, following its connections from the first block. */
export function routeTypes(nodes: string | null, edges: string | null): string[] {
  try {
    const list: { id: string; type: string }[] = JSON.parse(nodes || "[]");
    const links: { source: string; target: string }[] = JSON.parse(edges || "[]");
    const targets = new Set(links.map((l) => l.target));
    const byId = new Map(list.map((n) => [n.id, n]));
    const seen = new Set<string>();
    const queue = list.filter((n) => !targets.has(n.id)).map((n) => n.id);
    const types: string[] = [];
    while (queue.length) {
      const id = queue.shift()!;
      const node = byId.get(id);
      if (!node || seen.has(id)) continue;
      seen.add(id);
      types.push(node.type);
      queue.push(...links.filter((l) => l.source === id).map((l) => l.target));
    }
    // blocks caught in a loop still count
    return [...types, ...list.filter((n) => !seen.has(n.id)).map((n) => n.type)];
  } catch {
    return [];
  }
}
