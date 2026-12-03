const RESIDENTIAL_FORMS = Object.freeze(['craftsman', 'courtyard', 'ranch', 'coastal-modern']);

function stableIndex(value, length) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % length;
}

export function residentialHouseLayout(parcel) {
  if (!parcel || parcel.kit !== 'detached-house' || !parcel.id?.startsWith('parcel-v2-')) return null;

  const width = parcel.width, depth = parcel.depth, height = parcel.height;
  const styleSeed = stableIndex(parcel.id, 12);
  const form = parcel.hub === 'starfish-key'
    ? (styleSeed % 4 === 0 ? 'craftsman' : 'coastal-modern')
    : parcel.hub === 'west-cape'
      ? ['coastal-modern', 'coastal-modern', 'courtyard', 'craftsman'][styleSeed % 4]
      : RESIDENTIAL_FORMS[styleSeed % RESIDENTIAL_FORMS.length];
  const lowerWingHeight = Math.min(height * 0.56, 3.8);
  let main, wings, roofPitch, roofStyle, porchWidth, bayWindow = false;

  if (form === 'craftsman') {
    main = { x: 0, z: -depth * 0.16, width, depth: depth * 0.68, height };
    wings = [{ x: 0, z: depth * 0.34, width: width * 0.6, depth: depth * 0.32, height: Math.min(height, 3.8) }];
    roofPitch = Math.PI / 8;
    roofStyle = 'gable';
    porchWidth = Math.min(6, width * 0.44);
    bayWindow = true;
  } else if (form === 'courtyard') {
    main = { x: 0, z: -depth * 0.15, width: width * 0.86, depth: depth * 0.7, height };
    wings = [-1, 1].map(side => ({
      x: side * width * 0.33, z: depth * 0.32,
      width: width * 0.22, depth: depth * 0.36, height: lowerWingHeight,
    }));
    roofPitch = Math.PI / 9;
    roofStyle = 'gable';
    porchWidth = Math.min(5, width * 0.34);
  } else if (form === 'ranch') {
    const garageSide = stableIndex(`${parcel.id}:garage`, 2) ? 1 : -1;
    main = { x: 0, z: -depth * 0.15, width: width * 0.96, depth: depth * 0.7, height: Math.min(height, Math.max(4.6, height * 0.78)) };
    wings = [{
      x: garageSide * width * 0.29, z: depth * 0.32,
      width: width * 0.38, depth: depth * 0.34, height: Math.min(lowerWingHeight, 3.3),
    }];
    roofPitch = Math.PI / 12;
    roofStyle = 'hip';
    porchWidth = Math.min(5.4, width * 0.38);
  } else {
    main = { x: -width * 0.06, z: -depth * 0.09, width: width * 0.76, depth: depth * 0.8, height };
    wings = [{
      x: width * 0.31, z: depth * 0.2,
      width: width * 0.34, depth: depth * 0.54, height: lowerWingHeight,
    }];
    roofPitch = Math.PI / 10;
    roofStyle = 'flat';
    porchWidth = Math.min(5.6, width * 0.42);
  }

  return Object.freeze({
    form, main: Object.freeze(main), wings: Object.freeze(wings.map(wing => Object.freeze(wing))),
    roofPitch, roofStyle, porchWidth, porchDepth: form === 'courtyard' ? 1.5 : 1.7, bayWindow,
  });
}
