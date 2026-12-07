import test from 'node:test';
import assert from 'node:assert/strict';
import { getCountyMetadata } from '../data/indianaCountiesData';
import { getDefaultParamsForRegion } from './networkEngine';
import { buildMicroPlot, PLOT_SIZE_METERS } from './microPlotEngine';

test('buildMicroPlot generates realistic metered trees inside 30x30m bounds scaling with county canopy', () => {
  const brown = getCountyMetadata('18013', 'Brown');
  const benton = getCountyMetadata('18007', 'Benton');

  const brownPlot = buildMicroPlot(brown, getDefaultParamsForRegion('knobs'), 'summer-drought');
  const bentonPlot = buildMicroPlot(benton, getDefaultParamsForRegion('northern'), 'summer-drought');

  assert.equal(brownPlot.plotSizeMeters, PLOT_SIZE_METERS);
  assert.ok(brownPlot.trees.length > bentonPlot.trees.length, 'High-canopy Brown plot should contain more stems than low-canopy Benton');
  assert.ok(brownPlot.links.length > 0, 'Brown County micro-plot should have active hyphal links');

  for (const tree of brownPlot.trees) {
    assert.ok(tree.xMeters >= 0 && tree.xMeters <= PLOT_SIZE_METERS);
    assert.ok(tree.yMeters >= 0 && tree.yMeters <= PLOT_SIZE_METERS);
    assert.ok(tree.ageYears >= 10, `Age should be realistic: ${tree.ageYears}`);
    assert.ok(tree.heightFeet >= 15, `Height should be realistic: ${tree.heightFeet}`);
    assert.ok(tree.biomassLbs > 0, 'Biomass should be positive');
    assert.ok(tree.crownRadiusMeters > 1, 'Crown radius should be positive');
    assert.ok(tree.rootRadiusMeters > tree.crownRadiusMeters, 'Root exploration radius should extend beyond crown drip-line');
  }
});

test('every micro-plot tree fungal microbiome colonization breakdown sums to exactly 100%', () => {
  const monroe = getCountyMetadata('18105', 'Monroe');
  const plot = buildMicroPlot(monroe, getDefaultParamsForRegion('knobs'), 'spring-flush');

  for (const tree of plot.trees) {
    assert.ok(tree.fungalMicrobiome.length >= 1);
    const totalPct = tree.fungalMicrobiome.reduce((acc, item) => acc + item.sharePct, 0);
    assert.equal(totalPct, 100, `Expected microbiome shares for ${tree.tag} to sum to 100, got ${totalPct}`);
  }
});

test('summer-drought season amplifies hydraulic lift water transfer and lowers soil moisture compared to spring-flush', () => {
  const brown = getCountyMetadata('18013', 'Brown');
  const params = getDefaultParamsForRegion('knobs');

  const springPlot = buildMicroPlot(brown, params, 'spring-flush');
  const summerPlot = buildMicroPlot(brown, params, 'summer-drought');

  assert.ok(
    summerPlot.soilMoisturePct < springPlot.soilMoisturePct,
    `Summer moisture (${summerPlot.soilMoisturePct}%) should be lower than spring (${springPlot.soilMoisturePct}%)`
  );

  const springEcmWater = springPlot.links
    .filter((l) => l.guild === 'ECM')
    .reduce((acc, l) => acc + l.waterLitersWk, 0);
  const summerEcmWater = summerPlot.links
    .filter((l) => l.guild === 'ECM')
    .reduce((acc, l) => acc + l.waterLitersWk, 0);

  assert.ok(
    summerEcmWater > springEcmWater,
    `Summer ECM hydraulic lift water flux (${summerEcmWater}) should exceed spring (${springEcmWater})`
  );
});

test('high mesophication pressure reduces organic matter and stresses regenerating ECM networks', () => {
  const brown = getCountyMetadata('18013', 'Brown');
  const healthyParams = { mesophicationPressure: 20, droughtStress: 0.25, thinningIntensity: 15 };
  const stressedParams = { mesophicationPressure: 85, droughtStress: 0.25, thinningIntensity: 0 };

  const healthyPlot = buildMicroPlot(brown, healthyParams, 'summer-drought');
  const stressedPlot = buildMicroPlot(brown, stressedParams, 'summer-drought');

  assert.ok(
    stressedPlot.organicMatterPct < healthyPlot.organicMatterPct,
    'High mesophication should lower slow-cycling soil organic matter percentage'
  );
  assert.ok(
    stressedPlot.horizons.length === 4,
    'Micro-plot should expose all 4 soil horizons (O, A, B, C)'
  );
});
