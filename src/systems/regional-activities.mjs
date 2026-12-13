import { DESTINATIONS } from '../world/destinations.mjs';
import { worldToLegacy } from '../world/manifest.mjs';

function stop(name, task, mode = 'land', seconds = 0, point) {
  const destination = DESTINATIONS.find(site => site.name === name);
  const center = point ?? destination?.center;
  if (!center) throw new Error('Missing activity stop ' + name);
  return { name, task, mode, seconds, position: worldToLegacy(...center),
    target: destination ?? {name, center, regionId:'silver-lake'} };
}

export const routes = new Map([
  ['courier', { title: 'Across the county', reward: 480, stops: [
    stop('Union Station', 'Collect the express envelope on foot', 'foot'),
    stop('Westbrook Market', 'Get the market stamp'),
    stop('West Cape Lighthouse', 'Deliver to the keeper on foot', 'foot'),
  ] }],
  ['rescue', { title: 'Last light rescue', reward: 420, stops: [
    stop('North Range Trailhead', 'Check in with the trail crew'),
    stop('Eagle Pass Overlook', 'Pick up the stranded hiker by car', 'car', 180),
    stop('Switchback Lodge', 'Drive the hiker to shelter', 'car'),
  ] }],
  ['photo', { title: 'Pinewood field notes', reward: 280, stops: [
    stop('Pinewood Ranger Station', 'Collect the camera on foot', 'foot'),
    stop('Fern Hollow Picnic Area', 'Frame the clearing on foot', 'photo'),
    stop('Pinewood Campground', 'Frame the campground on foot', 'photo'),
    stop('Pinewood Ranger Station', 'Return the field camera'),
  ] }],
  ['desert', { title: 'Redstone compass run', reward: 320, stops: [
    stop('Redstone Fuel Stop', 'Check your bearings'),
    stop('Dry Creek Camp', 'Locate the survey camp', 'land', 150),
    stop('Redstone Rock Arch', 'Find the western arch', 'land', 150),
    stop('Coyote Ridge Trading Post', 'Turn in the survey log'),
  ] }],
  ['produce', { title: 'Morning harvest', reward: 350, stops: [
    stop('Orchard House', 'Load fruit into a car', 'car'),
    stop('Harvest Barn', 'Collect the second crate', 'car'),
    stop('Golden Valley Farmstand', 'Unload the crates on foot', 'foot'),
  ] }],
  ['coastal', { title: 'Coast road rally', reward: 400, stops: [
    stop('Sunset Cinema', 'Line up in a car', 'car'),
    stop('Ocean Drive Boardwalk', 'Drive to the boardwalk', 'car', 300),
    stop('Causeway Beach', 'Cross the causeway to finish', 'car', 300),
  ] }],
  ['lake', { title: 'Silver Lake circuit', reward: 380, stops: [
    stop('West landing', 'Reach the shoreline on foot', 'foot', 0, [-2052,-2000]),
    stop('North buoy', 'Board with E and steer north', 'boat', 0, [-1400,-2310]),
    stop('East buoy', 'Round the eastern marker', 'boat', 0, [-900,-2000]),
    stop('South buoy', 'Turn back toward the dam', 'boat', 0, [-1400,-1690]),
    stop('West landing', 'Return to the launch', 'boat', 0, [-2048,-2000]),
    stop('West landing', 'Step ashore with E', 'foot', 0, [-2052,-2000]),
  ] }],
  ['cargo', { title: 'Runway freight', reward: 520, stops: [
    stop('Port Azure Terminal', 'Collect the cargo manifest on foot', 'foot'),
    stop('Aviation Heritage Hangar', 'Drive the shipment to the hangar', 'car'),
    stop('Airfield Terminal', 'Deliver the paperwork on foot', 'foot'),
  ] }],
]);
