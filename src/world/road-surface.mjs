/** Half-width of the visible paved ribbon, in world metres. */
export const ROAD_SURFACE_LIFT = 0.035;
export const ROAD_MARKING_LIFT = 0.055;
export const BRIDGE_DECK_OFFSET = 4.2;
export const BRIDGE_MARKING_LIFT = 0.02;

export function roadHalfWidth(edge) {
  if (edge.bridge) return 4.8;
  if (edge.roadClass === 'boulevard') return 7.8;
  if (edge.roadClass === 'collector') return 5.5;
  if (edge.kind === 'local') return 3.8;
  if (edge.id?.startsWith('ring-')) return 4.6;
  if (edge.id?.includes('farm-road') || edge.id?.includes('scenic')) return 3.8;
  if (edge.id?.includes('truck-route')) return 5.2;
  return 4.2;
}
