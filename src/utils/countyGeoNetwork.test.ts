import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  buildCountyStandClusters,
  buildGeoTreeNetwork,
  filterGeoEdges,
  getProjectedIndianaMap,
  getViewportCounties,
  getZoomTier,
} from './countyGeoNetwork';

test('projects all 92 Indiana counties with valid SVG paths and centroids inside viewport', () => {
  const dataset = getProjectedIndianaMap();
  assert.equal(dataset.counties.length, 92);
  assert.ok(dataset.corridors.length >= 10);

  for (const county of dataset.counties) {
    assert.ok(county.pathD.startsWith('M'), `${county.name} must have a valid SVG path`);
    assert.ok(county.centroid[0] > 0 && county.centroid[0] < MAP_WIDTH);
    assert.ok(county.centroid[1] > 0 && county.centroid[1] < MAP_HEIGHT);
  }

  const brown = dataset.counties.find((c) => c.name === 'Brown');
  const monroe = dataset.counties.find((c) => c.name === 'Monroe');
  const martin = dataset.counties.find((c) => c.name === 'Martin');
  assert.ok(brown && monroe && martin);
  assert.equal(brown.regionId, 'knobs');
  assert.equal(monroe.regionId, 'knobs');
  assert.equal(martin.regionId, 'lower-wabash');
  assert.ok(brown.canopyCoverPct > 70);
});

test('semantic zoom tiers map zoom scales to state, county, and network cleanly', () => {
  assert.equal(getZoomTier(1.0), 'state');
  assert.equal(getZoomTier(1.5), 'state');
  assert.equal(getZoomTier(1.8), 'county');
  assert.equal(getZoomTier(2.8), 'county');
  assert.equal(getZoomTier(3.5), 'network');
  assert.equal(getZoomTier(6.0), 'network');
});

test('tree density and mycorrhizal network links scale with real county canopy density', () => {
  const dataset = getProjectedIndianaMap();
  const brown = dataset.counties.find((c) => c.name === 'Brown')!;
  const benton = dataset.counties.find((c) => c.name === 'Benton')!;

  const params = { mesophicationPressure: 50, droughtStress: 0.35, thinningIntensity: 0 };
  const brownNet = buildGeoTreeNetwork([brown], params);
  const bentonNet = buildGeoTreeNetwork([benton], params);

  assert.ok(
    brownNet.nodes.length > bentonNet.nodes.length * 2,
    `Expected Brown County (${brownNet.nodes.length}) to have >2x trees of agricultural Benton County (${bentonNet.nodes.length})`
  );
  assert.ok(
    brownNet.edges.length > bentonNet.edges.length,
    'Heavily forested Brown County should form substantially more mycorrhizal bridges than Benton'
  );

  // Verify guild compatibility on symbiotic edges
  const nodeMap = new Map(brownNet.nodes.map((n) => [n.id, n]));
  for (const edge of brownNet.edges) {
    if (edge.guild === 'Allelopathy') continue;
    const src = nodeMap.get(edge.sourceId);
    const tgt = nodeMap.get(edge.targetId);
    assert.ok(src && tgt);
    assert.equal(src.guild, tgt.guild);
  }
});

test('viewport culling isolates local counties at high zoom and clusters build for all counties', () => {
  const dataset = getProjectedIndianaMap();
  const brown = dataset.counties.find((c) => c.name === 'Brown')!;
  const zoomedViewBox = {
    x: brown.centroid[0] - 60,
    y: brown.centroid[1] - 54,
    w: 120,
    h: 108,
  };
  const visible = getViewportCounties(dataset.counties, zoomedViewBox);
  assert.ok(visible.some((c) => c.name === 'Brown'));
  assert.ok(visible.some((c) => c.name === 'Monroe'));
  assert.ok(visible.length < 25, `Expected focused viewport subset, got ${visible.length}`);

  const clusters = buildCountyStandClusters(visible);
  assert.ok(clusters.length >= visible.length);

  const net = buildGeoTreeNetwork(visible, {
    mesophicationPressure: 45,
    droughtStress: 0.3,
    thinningIntensity: 10,
  });
  const ecmOnly = filterGeoEdges(net.edges, 'ECM', 'all');
  assert.ok(ecmOnly.length > 0 && ecmOnly.every((e) => e.guild === 'ECM'));
});
