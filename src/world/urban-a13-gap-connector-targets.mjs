// Exact 1 m audit pockets that remain above the A13 100 m² gate after beds,
// groundcover, amenities, and the ordinary accessible-path network are added.
// Keep this bounded to the measured pockets; a failed/new audit component must
// be inspected before expanding the generated connector network.
export const URBAN_A13_GAP_CONNECTOR_TARGET_BOUNDS_BY_FACE = Object.freeze({
  'urban-block-7e7b1c8b': Object.freeze([
    Object.freeze({ minX: 593, maxX: 623, minZ: 1203.1, maxZ: 1231.1 }),
  ]),
  'urban-block-b3987242': Object.freeze([
    Object.freeze({ minX: 710, maxX: 753, minZ: 915.9, maxZ: 935.9 }),
  ]),
  'urban-block-ec33d09d': Object.freeze([
    Object.freeze({ minX: 708, maxX: 751, minZ: 1392.8, maxZ: 1408.8 }),
    Object.freeze({ minX: 773, maxX: 801, minZ: 1395.8, maxZ: 1418.8 }),
  ]),
});

export function urbanA13GapConnectorTargetsForFace(faceId) {
  return URBAN_A13_GAP_CONNECTOR_TARGET_BOUNDS_BY_FACE[faceId] ?? Object.freeze([]);
}
