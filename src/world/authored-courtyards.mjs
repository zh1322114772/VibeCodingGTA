import { legacyToWorld, worldToLegacy } from './manifest.mjs';
import { createNeonMileGardenPlan } from './urban-courtyard-park.mjs';
import { createNeonMileApproachCourtPlan } from './neon-mile-approach-court.mjs';
import { createDowntownMarketCommonsPlan } from './downtown-market-commons.mjs';
import { createDowntownCivicPlazaPlan } from './downtown-civic-plaza.mjs';
const marketCommonsCenter = worldToLegacy(627.1261623835549, 696.0544373099686);
const marketCommonsEntrances = [
  worldToLegacy(759.0353711617465, 583.6444007612652),
  worldToLegacy(746.0929015337616, 701.1736516993677),
].map(point => [point.x - marketCommonsCenter.x, point.z - marketCommonsCenter.z]);
export const authoredCourtyards = Object.freeze([
  createDowntownCivicPlazaPlan(),
  createNeonMileGardenPlan(),
  createDowntownMarketCommonsPlan({ center: [marketCommonsCenter.x, marketCommonsCenter.z], entrances: marketCommonsEntrances }),
  createNeonMileApproachCourtPlan(),
]);
export const courtyardWorldCenters = authoredCourtyards.filter((park,index)=>index<3||park.excludeUrbanFaces)
  .map(park=>{
    const center=legacyToWorld(...park.center);
    return [center.x,center.z];
  });
