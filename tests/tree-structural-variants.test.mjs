import test from 'node:test';
import assert from 'node:assert/strict';
import { treeStructuralRecipe, treeStructuralVariant } from '../src/world/tree-structural-variants.mjs';

test('forest tree structural recipes are deterministic and vary branch and canopy topology', () => {
  for (const species of ['pine', 'fir', 'oak']) {
    const recipes = [0, 1, 2, 3].map(variant => treeStructuralRecipe(species, variant));
    const signatures = recipes.map(recipe => JSON.stringify(recipe));
    assert.equal(new Set(signatures).size, 4, `${species} should have four structural forms`);
    for (let variant = 0; variant < 4; variant += 1) {
      assert.deepEqual(treeStructuralRecipe(species, variant), recipes[variant],
        `${species} variant ${variant} should reproduce exactly`);
    }
  }
});

test('forest tree structural recipes stay within a small geometry budget', () => {
  for (const species of ['pine', 'fir', 'oak']) {
    for (let variant = 0; variant < 4; variant += 1) {
      const recipe = treeStructuralRecipe(species, variant);
      if (species === 'oak') {
        assert.ok(recipe.crowns.length <= 5);
        assert.ok(recipe.branchAngles.length <= 4);
        assert.ok(recipe.crowns.every(([, y, , radius]) => y >= .6 && y <= 1 && radius >= .18 && radius <= .32));
      } else {
        assert.ok(recipe.tiers.length <= 6);
        assert.ok(recipe.branches.length <= 25);
        assert.ok(recipe.tiers.every(([y, radius, height]) => y >= .25 && y <= 1 && radius > 0 && height > 0));
      }
    }
  }
  assert.equal(treeStructuralRecipe('willow', 0), null);
  assert.throws(() => treeStructuralRecipe('pine', 4), RangeError);
  assert.equal(treeStructuralVariant('pine', 4), 0, 'seed variant 4 should reuse structural form 0');
  assert.equal(treeStructuralVariant('fir', 5), 1, 'seed variant 5 should reuse structural form 1');
  assert.equal(treeStructuralVariant('willow', 5), 0, 'species without structural recipes should use geometry key 0');
});
