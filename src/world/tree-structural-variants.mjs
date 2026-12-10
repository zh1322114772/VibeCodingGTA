const CONIFER_TIERS = Object.freeze({
  pine: Object.freeze([
    Object.freeze([[.34,.31,.5],[.53,.27,.45],[.72,.21,.38],[.9,.12,.25]]),
    Object.freeze([[.3,.3,.48],[.47,.28,.46],[.64,.24,.42],[.8,.18,.35],[.94,.09,.2]]),
    Object.freeze([[.36,.34,.53],[.59,.27,.43],[.77,.22,.37],[.93,.11,.24]]),
    Object.freeze([[.31,.31,.49],[.49,.29,.47],[.68,.24,.41],[.84,.17,.34],[.96,.08,.19]]),
  ]),
  fir: Object.freeze([
    Object.freeze([[.3,.32,.57],[.48,.29,.53],[.66,.24,.45],[.82,.17,.35],[.95,.09,.2]]),
    Object.freeze([[.28,.31,.54],[.44,.29,.52],[.6,.25,.47],[.75,.21,.41],[.88,.14,.31],[.98,.07,.17]]),
    Object.freeze([[.33,.34,.59],[.54,.29,.51],[.71,.23,.43],[.86,.16,.33],[.97,.08,.19]]),
    Object.freeze([[.29,.32,.55],[.47,.3,.53],[.64,.25,.47],[.79,.2,.4],[.91,.13,.3],[.99,.06,.15]]),
  ]),
  cypress: Object.freeze([
    Object.freeze([[.28,.2,.53],[.49,.2,.52],[.7,.18,.45],[.89,.12,.3]]),
    Object.freeze([[.26,.19,.5],[.44,.2,.52],[.62,.19,.49],[.79,.16,.4],[.94,.1,.26]]),
    Object.freeze([[.3,.21,.56],[.54,.2,.5],[.73,.17,.43],[.91,.11,.29]]),
    Object.freeze([[.27,.19,.51],[.47,.2,.53],[.66,.18,.47],[.83,.14,.38],[.96,.08,.22]]),
  ]),
});

const OAK_CROWNS = Object.freeze([
  Object.freeze([[0,.86,0,.29],[-.27,.66,.02,.23],[.26,.69,-.06,.24],[-.08,.96,.11,.19],[.13,.64,.23,.2]]),
  Object.freeze([[0,.91,0,.26],[-.31,.72,.08,.24],[.27,.67,-.12,.22],[-.08,.64,-.25,.2],[.17,.82,.2,.21]]),
  Object.freeze([[0,.83,0,.31],[-.22,.68,-.16,.24],[.31,.72,.03,.23],[-.11,.96,.14,.18],[.1,.62,.24,.22]]),
  Object.freeze([[0,.89,0,.28],[-.3,.67,-.08,.23],[.22,.65,.17,.22],[-.12,.79,.26,.2],[.15,.99,-.05,.18]]),
]);

/** Small, fixed topology sets used by the full-detail instanced forest meshes. */
export function treeStructuralRecipe(species, variant = 0) {
  if (!Number.isInteger(variant) || variant < 0 || variant > 3) {
    throw new RangeError('Tree structural variant must be an integer from 0 to 3');
  }
  if (Object.hasOwn(CONIFER_TIERS, species)) {
    const tiers = CONIFER_TIERS[species][variant];
    const branches = [];
    const branchCount = variant === 1 || variant === 3 ? 5 : 4;
    for (let tierIndex = 0; tierIndex < tiers.length - 1; tierIndex += 1) {
      const [y, radius] = tiers[tierIndex];
      const phase = (variant * .37 + tierIndex * .71) % (Math.PI * 2);
      for (let branchIndex = 0; branchIndex < branchCount; branchIndex += 1) {
        const angle = phase + branchIndex * Math.PI * 2 / branchCount;
        const length = radius * (.62 + ((branchIndex + variant) % 3) * .08);
        branches.push(Object.freeze({
          from: Object.freeze([Math.sin(angle) * .07, y, Math.cos(angle) * .07]),
          to: Object.freeze([Math.sin(angle) * length, y + .045 + (branchIndex % 2) * .025, Math.cos(angle) * length]),
          radius: .014 + (branchIndex % 2) * .003,
        }));
      }
    }
    return Object.freeze({
      tiers: Object.freeze(tiers.map(tier => Object.freeze([...tier]))),
      branches: Object.freeze(branches),
    });
  }
  if (species === 'oak') {
    return Object.freeze({
      crowns: Object.freeze(OAK_CROWNS[variant].map(crown => Object.freeze([...crown]))),
      branchAngles: Object.freeze(variant % 2
        ? [-1.02, .84, 2.05, -2.42]
        : [-.82, 1.14, 2.42, -2.02]),
    });
  }
  return null;
}

/** Map wider seeded variant ranges onto the four available structural forms. */
export function treeStructuralVariant(species, variant = 0) {
  if (!Number.isInteger(variant) || variant < 0) {
    throw new RangeError('Tree variant must be a non-negative integer');
  }
  return treeStructuralRecipe(species, 0) ? variant % 4 : 0;
}
