/** Local mesh dimensions before the instance scales X/Z by radius and Y by height. */
export const TREE_TRUNK = Object.freeze({ top: .055, base: .12, height: .72 });

export function treeTrunkBound(tree, center, groundY) {
  // Use the widest section for ground actors. Aircraft also check up to the crown.
  const radius = tree.radius * TREE_TRUNK.base;
  return {
    kind: 'tree-trunk', id: tree.id, chunk: tree.chunk,
    x: center.x, y: groundY, z: center.z, radius,
    w: radius * 2, d: radius * 2, h: tree.height * TREE_TRUNK.height,
    crownHeight: tree.height,
  };
}
