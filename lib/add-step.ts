type Placed = { id: string; type: string; position: { x: number; y: number } };
type Link = { source: string; target: string };

/**
 * Where a tapped block goes: under the selected block if that has room, else
 * under the lowest block that does. Only a condition may have several below it.
 */
export function placeStep(nodes: Placed[], edges: Link[], selectedId?: string) {
  const childrenOf = (id: string) => edges.filter((e) => e.source === id).length;
  const open = (n: Placed) => n.type === "Condition" || !childrenOf(n.id);
  const parent =
    nodes.find((n) => n.id === selectedId && open(n)) ??
    [...nodes].filter(open).sort((a, b) => b.position.y - a.position.y)[0];
  if (!parent) return { parentId: undefined, position: { x: 0, y: 0 } };
  return {
    parentId: parent.id,
    position: { x: parent.position.x + childrenOf(parent.id) * 320, y: parent.position.y + 160 },
  };
}
