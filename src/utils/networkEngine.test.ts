import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStandNetwork,
  computeStatewideSummary,
  filterNetworkEdges,
  generateRegionalCsvReport,
  getDefaultParamsForRegion,
} from './networkEngine';
import { INDIANA_REGIONS, INDIANA_SPECIES } from '../data/indianaForestData';

test('statewide FIA dataset covers all 4 Indiana survey units and ~4.7M+ acres', () => {
  const summary = computeStatewideSummary();
  assert.equal(summary.unitCount, 4);
  assert.ok(summary.totalAcres > 4_500_000 && summary.totalAcres < 5_000_000);
  assert.equal(INDIANA_REGIONS.length, 4);
  assert.equal(INDIANA_SPECIES.length, 8);
});

test('Knobs baseline stand builds intact ECM hub trees and guild-compatible symbiotic edges', () => {
  const params = getDefaultParamsForRegion('knobs');
  const model = buildStandNetwork('knobs', params);

  assert.equal(model.regionId, 'knobs');
  assert.ok(model.nodes.length === 15);
  assert.ok(model.edges.length > 10, 'Expected substantial mycorrhizal connectivity in Knobs stand');

  const hubs = model.nodes.filter((n) => n.isHub);
  assert.ok(hubs.length >= 2, 'Expected at least 2 mature ECM keystone hub trees');

  // Verify no direct symbiotic (non-allelopathic) edge crosses ECM and AM guilds
  const nodeMap = new Map(model.nodes.map((n) => [n.id, n]));
  for (const edge of model.edges) {
    if (edge.guild === 'Allelopathy') continue;
    const src = nodeMap.get(edge.sourceId);
    const tgt = nodeMap.get(edge.targetId);
    assert.ok(src && tgt);
    assert.equal(src.guild, tgt.guild, 'Symbiotic mycorrhizal links must connect matching fungal guilds');
    assert.equal(edge.guild, src.guild);
  }
});

test('high mesophication pressure reduces soil carbon stability, organic N retention, and oak seedling survival', () => {
  const lowMeso = buildStandNetwork('knobs', {
    mesophicationPressure: 20,
    droughtStress: 0.3,
    thinningIntensity: 10,
  });
  const highMeso = buildStandNetwork('knobs', {
    mesophicationPressure: 88,
    droughtStress: 0.3,
    thinningIntensity: 0,
  });

  assert.ok(
    lowMeso.metrics.soilCarbonStabilityPct > highMeso.metrics.soilCarbonStabilityPct,
    'Low mesophication should sustain higher soil carbon stability'
  );
  assert.ok(
    lowMeso.metrics.organicNitrogenRetentionPct > highMeso.metrics.organicNitrogenRetentionPct,
    'Low mesophication should sustain higher organic nitrogen retention'
  );
  assert.ok(
    lowMeso.metrics.oakSeedlingSurvivalPct > highMeso.metrics.oakSeedlingSurvivalPct,
    'Oak seedling survival must drop under severe mesophication'
  );
});

test('elevated drought stress increases ECM hydraulic water & signal flux on hub links', () => {
  const moist = buildStandNetwork('upland-flats', {
    mesophicationPressure: 40,
    droughtStress: 0.1,
    thinningIntensity: 0,
  });
  const drought = buildStandNetwork('upland-flats', {
    mesophicationPressure: 40,
    droughtStress: 0.85,
    thinningIntensity: 0,
  });

  const avgWaterMoist =
    moist.edges
      .filter((e) => e.guild === 'ECM')
      .reduce((acc, e) => acc + e.waterSignalFlux, 0) /
    moist.edges.filter((e) => e.guild === 'ECM').length;

  const avgWaterDrought =
    drought.edges
      .filter((e) => e.guild === 'ECM')
      .reduce((acc, e) => acc + e.waterSignalFlux, 0) /
    drought.edges.filter((e) => e.guild === 'ECM').length;

  assert.ok(
    avgWaterDrought > avgWaterMoist,
    'ECM hydraulic lift & water signaling should increase during drought stress'
  );
});

test('shelterwood thinning removes targeted AM midstory stems and boosts oak seedling survival', () => {
  const unthinned = buildStandNetwork('knobs', {
    mesophicationPressure: 60,
    droughtStress: 0.35,
    thinningIntensity: 0,
  });
  const thinned = buildStandNetwork('knobs', {
    mesophicationPressure: 60,
    droughtStress: 0.35,
    thinningIntensity: 30,
  });

  const suppressedCount = thinned.nodes.filter((n) => n.suppressedByThinning).length;
  assert.ok(suppressedCount >= 2, 'Expected AM midstory stems to be thinned at 30% shelterwood');
  assert.ok(thinned.metrics.oakSeedlingSurvivalPct > unthinned.metrics.oakSeedlingSurvivalPct);
  assert.ok(thinned.metrics.effectiveCanopyPct < unthinned.metrics.effectiveCanopyPct);
});

test('filterNetworkEdges isolates ECM and AM guilds accurately', () => {
  const model = buildStandNetwork('lower-wabash', getDefaultParamsForRegion('lower-wabash'));
  const ecmOnly = filterNetworkEdges(model.edges, 'ECM', 'all');
  const amOnly = filterNetworkEdges(model.edges, 'AM', 'all');

  assert.ok(ecmOnly.length > 0 && ecmOnly.every((e) => e.guild === 'ECM'));
  assert.ok(amOnly.length > 0 && amOnly.every((e) => e.guild === 'AM'));
});

test('CSV export includes regional metadata and active stand node rows', () => {
  const csv = generateRegionalCsvReport('northern', getDefaultParamsForRegion('northern'));
  assert.ok(csv.includes('Northern Unit'));
  assert.ok(csv.includes('Scientific Name,Guild,Stratum'));
  assert.ok(csv.includes('Quercus alba'));
});
