import { geoContains, geoMercator, geoPath } from 'd3-geo';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import rawIndianaGeo from '../data/indianaCountiesGeo.json';
import {
  FungalGuild,
  NutrientLayer,
  RegionId,
  SpeciesProfile,
  TreeStratum,
  getSpeciesById,
} from '../data/indianaForestData';
import { IndianaCountyRecord, getCountyMetadata } from '../data/indianaCountiesData';
import { SimulationParams } from './networkEngine';

export type MapZoomTier = 'state' | 'county' | 'network';

export interface ProjectedCounty extends IndianaCountyRecord {
  pathD: string;
  centroid: [number, number];
  bounds: [[number, number], [number, number]];
  width: number;
  height: number;
  feature: Feature<Geometry, { fips: string; name: string }>;
}

export interface GeoStandCluster {
  id: string;
  countyFips: string;
  countyName: string;
  regionId: RegionId;
  x: number;
  y: number;
  dominantGuild: FungalGuild;
  canopyDensity: number;
  treeCount: number;
}

export interface GeoTreeNode {
  id: string;
  countyFips: string;
  countyName: string;
  regionId: RegionId;
  speciesId: string;
  species: SpeciesProfile;
  guild: FungalGuild;
  stratum: TreeStratum;
  x: number;
  y: number;
  dbhInches: number;
  isHub: boolean;
  degree: number;
  carbonFluxGrams: number;
  nitrogenUptakeMg: number;
  phosphorusUptakeMg: number;
  waterTransferLiters: number;
}

export interface GeoHyphalEdge {
  id: string;
  sourceId: string;
  targetId: string;
  countyFips: string;
  guild: FungalGuild | 'Allelopathy';
  fungalTaxon: string;
  strength: number;
  carbonTransfer: number;
  nitrogenTransfer: number;
  phosphorusTransfer: number;
  waterSignalFlux: number;
  status: 'Active' | 'Stressed' | 'Inhibitory';
  description: string;
}

export interface RegionalCorridorLink {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  guild: FungalGuild;
  label: string;
}

export interface ProjectedMapDataset {
  width: number;
  height: number;
  counties: ProjectedCounty[];
  countyByFips: Map<string, ProjectedCounty>;
  graticuleLat: Array<{ lat: number; y: number; label: string }>;
  graticuleLon: Array<{ lon: number; x: number; label: string }>;
  corridors: RegionalCorridorLink[];
}

export const MAP_WIDTH = 840;
export const MAP_HEIGHT = 760;

const INDIANA_COLLECTION = rawIndianaGeo as unknown as FeatureCollection<
  Geometry,
  { fips: string; name: string }
>;

// Deterministic PRNG (Mulberry32) so every county's trees & networks are 100% reproducible
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashFips(fips: string): number {
  let h = 2166136261;
  for (let i = 0; i < fips.length; i++) {
    h ^= fips.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function getZoomTier(zoom: number): MapZoomTier {
  if (zoom >= 3.2) return 'network';
  if (zoom >= 1.65) return 'county';
  return 'state';
}

const projection = geoMercator().fitExtent(
  [
    [52, 34],
    [MAP_WIDTH - 52, MAP_HEIGHT - 38],
  ],
  INDIANA_COLLECTION
);

const pathGenerator = geoPath(projection);

let cachedDataset: ProjectedMapDataset | null = null;

export function getProjectedIndianaMap(): ProjectedMapDataset {
  if (cachedDataset) return cachedDataset;

  const counties: ProjectedCounty[] = INDIANA_COLLECTION.features.map((feature) => {
    const fips = feature.properties.fips;
    const name = feature.properties.name;
    const meta = getCountyMetadata(fips, name);
    const pathD = pathGenerator(feature) ?? '';
    const centroid = pathGenerator.centroid(feature) as [number, number];
    const bounds = pathGenerator.bounds(feature) as [[number, number], [number, number]];
    const width = Math.max(1, bounds[1][0] - bounds[0][0]);
    const height = Math.max(1, bounds[1][1] - bounds[0][1]);

    return {
      ...meta,
      pathD,
      centroid,
      bounds,
      width,
      height,
      feature,
    };
  });

  const countyByFips = new Map(counties.map((c) => [c.fips, c]));

  const graticuleLat = [38, 39, 40, 41].map((lat) => {
    const pt = projection([-86.2, lat]) ?? [0, 0];
    return { lat, y: pt[1], label: `${lat}°N` };
  });

  const graticuleLon = [-88, -87, -86, -85].map((lon) => {
    const pt = projection([lon, 39.8]) ?? [0, 0];
    return { lon, x: pt[0], label: `${Math.abs(lon)}°W` };
  });

  // Major Indiana macro-scale ecological corridors visible at Statewide / County scale
  const byName = new Map(counties.map((c) => [c.name, c]));
  const pairCorridors: Array<[string, string, FungalGuild, string]> = [
    ['Morgan', 'Monroe', 'ECM', 'Morgan-Monroe Oak-Hickory Ridge'],
    ['Monroe', 'Brown', 'ECM', 'Yellowwood–Brown County ECM Matrix'],
    ['Brown', 'Jackson', 'ECM', 'Knobstone Escarpment Corridor'],
    ['Monroe', 'Lawrence', 'ECM', 'Hoosier NF Upland Oak Spine'],
    ['Lawrence', 'Orange', 'ECM', 'Hoosier NF Karst-Ridge ECM Spine'],
    ['Orange', 'Crawford', 'ECM', 'Patoka–Crawford Continuous Canopy'],
    ['Crawford', 'Perry', 'ECM', 'Southern Hoosier NF Core'],
    ['Martin', 'Lawrence', 'ECM', 'White River–Knobs Transition'],
    ['Martin', 'Pike', 'AM', 'Patoka River Bottomland Corridor'],
    ['Pike', 'Gibson', 'AM', 'Lower Wabash Floodplain AM Belt'],
    ['Parke', 'Owen', 'ECM', 'Sugar Creek–Owen Hardwood Escarpment'],
    ['Ripley', 'Jennings', 'ECM', 'Big Oaks Southern Flatwoods'],
    ['Jennings', 'Jefferson', 'ECM', 'Muscatatuck–Clifty Falls Flatwoods'],
    ['Porter', 'LaPorte', 'ECM', 'Lake Michigan Dune & Oak Savanna'],
    ['Tippecanoe', 'Fountain', 'AM', 'Middle Wabash Riparian Corridor'],
  ];

  const corridors: RegionalCorridorLink[] = [];
  for (const [aName, bName, guild, label] of pairCorridors) {
    const a = byName.get(aName);
    const b = byName.get(bName);
    if (a && b) {
      corridors.push({
        id: `${a.fips}-${b.fips}`,
        x1: a.centroid[0],
        y1: a.centroid[1],
        x2: b.centroid[0],
        y2: b.centroid[1],
        guild,
        label,
      });
    }
  }

  cachedDataset = {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    counties,
    countyByFips,
    graticuleLat,
    graticuleLon,
    corridors,
  };

  return cachedDataset;
}

const ECM_POOL_BY_REGION: Record<RegionId, string[]> = {
  knobs: ['white-oak', 'northern-red-oak', 'shagbark-hickory', 'american-beech'],
  'lower-wabash': ['white-oak', 'shagbark-hickory', 'northern-red-oak', 'american-beech'],
  'upland-flats': ['shagbark-hickory', 'white-oak', 'american-beech', 'northern-red-oak'],
  northern: ['white-oak', 'northern-red-oak', 'american-beech', 'shagbark-hickory'],
};

const AM_POOL_BY_REGION: Record<RegionId, string[]> = {
  knobs: ['tulip-poplar', 'sugar-maple', 'black-walnut'],
  'lower-wabash': ['american-sycamore', 'black-walnut', 'tulip-poplar', 'sugar-maple'],
  'upland-flats': ['sugar-maple', 'tulip-poplar', 'american-sycamore', 'black-walnut'],
  northern: ['sugar-maple', 'american-sycamore', 'black-walnut', 'tulip-poplar'],
};

interface CountyBasePoint {
  id: string;
  x: number;
  y: number;
  dbhInches: number;
  stratum: TreeStratum;
  preferEcm: boolean;
  seedVal: number;
}

const countyPointCache = new Map<string, CountyBasePoint[]>();

/**
 * Deterministically samples geo-contained tree locations inside a county's exact Census polygon.
 * Tree count scales directly with real USFS FIA county canopy density (from 4 trees in Benton 2.4% up to 18 in Brown 78.4%).
 */
function getBasePointsForCounty(county: ProjectedCounty): CountyBasePoint[] {
  const existing = countyPointCache.get(county.fips);
  if (existing) return existing;

  const rand = mulberry32(hashFips(county.fips));
  const targetCount = clamp(Math.round(3 + (county.canopyCoverPct / 100) * 11), 4, 13);
  const [[minX, minY], [maxX, maxY]] = county.bounds;
  const padX = Math.min(5.5, county.width * 0.14);
  const padTop = Math.min(9.5, county.height * 0.24);
  const padBottom = Math.min(5, county.height * 0.12);

  const pts: CountyBasePoint[] = [];
  const minSpacing = Math.max(6.2, Math.min(county.width, county.height) / (Math.sqrt(targetCount) * 1.25));

  let attempts = 0;
  while (pts.length < targetCount && attempts < targetCount * 45) {
    attempts++;
    const x = minX + padX + rand() * Math.max(1, county.width - padX * 2);
    const y = minY + padTop + rand() * Math.max(1, county.height - padTop - padBottom);

    // Ensure point is strictly inside the true geographic Census county boundary
    const lonLat = projection.invert?.([x, y]);
    if (!lonLat || !geoContains(county.feature, lonLat)) continue;

    // Enforce crisp visual separation so trees don't stack directly on top of one another
    const tooClose = pts.some((p) => Math.hypot(p.x - x, p.y - y) < minSpacing);
    if (tooClose) continue;

    const idx = pts.length;
    const isHubSlot = idx < Math.max(1, Math.round((county.canopyCoverPct / 100) * 4));
    const isSapling = !isHubSlot && idx % 5 === 4;
    const stratum: TreeStratum = isHubSlot
      ? 'Canopy Hub'
      : isSapling
      ? 'Regenerating Sapling'
      : idx % 3 === 0
      ? 'Co-Dominant'
      : 'Midstory';

    const dbhInches = isHubSlot
      ? Math.round(26 + rand() * 10)
      : isSapling
      ? Math.round(5 + rand() * 4)
      : Math.round(13 + rand() * 12);

    pts.push({
      id: `${county.fips}-t${idx + 1}`,
      x: round1(x),
      y: round1(y),
      dbhInches,
      stratum,
      preferEcm: isHubSlot ? true : rand() * 100 < county.ecmSharePct,
      seedVal: rand(),
    });
  }

  // Fallback centroid node if polygon is tiny
  if (pts.length === 0) {
    pts.push({
      id: `${county.fips}-t1`,
      x: round1(county.centroid[0]),
      y: round1(county.centroid[1]),
      dbhInches: 28,
      stratum: 'Canopy Hub',
      preferEcm: true,
      seedVal: 0.5,
    });
  }

  countyPointCache.set(county.fips, pts);
  return pts;
}

/**
 * Generates Tier-2 county stand clusters (visible at medium county zoom 1.65x – 3.2x).
 */
export function buildCountyStandClusters(counties: ProjectedCounty[]): GeoStandCluster[] {
  const clusters: GeoStandCluster[] = [];
  for (const county of counties) {
    const pts = getBasePointsForCounty(county);
    const clusterCount = county.canopyCoverPct >= 45 ? 3 : county.canopyCoverPct >= 18 ? 2 : 1;
    const step = Math.max(1, Math.floor(pts.length / clusterCount));

    for (let i = 0; i < clusterCount && i * step < pts.length; i++) {
      const anchor = pts[i * step];
      clusters.push({
        id: `${county.fips}-c${i + 1}`,
        countyFips: county.fips,
        countyName: county.name,
        regionId: county.regionId,
        x: anchor.x,
        y: anchor.y,
        dominantGuild: i === 0 && county.ecmSharePct >= 48 ? 'ECM' : anchor.preferEcm ? 'ECM' : 'AM',
        canopyDensity: county.canopyCoverPct,
        treeCount: Math.max(2, Math.round(pts.length / clusterCount)),
      });
    }
  }
  return clusters;
}

/**
 * Builds the detailed Tier-3 geo-positioned trees & live mycorrhizal hyphal network
 * for a set of visible counties under the current ecological simulation parameters.
 */
export function buildGeoTreeNetwork(
  visibleCounties: ProjectedCounty[],
  params: SimulationParams
): { nodes: GeoTreeNode[]; edges: GeoHyphalEdge[] } {
  const mesophication = clamp(params.mesophicationPressure, 0, 100);
  const drought = clamp(params.droughtStress, 0, 1);
  const thinning = clamp(params.thinningIntensity, 0, 40);

  const nodes: GeoTreeNode[] = [];
  const edges: GeoHyphalEdge[] = [];

  for (const county of visibleCounties) {
    const basePoints = getBasePointsForCounty(county);
    const ecmPool = ECM_POOL_BY_REGION[county.regionId];
    const amPool = AM_POOL_BY_REGION[county.regionId];

    const countyNodes: GeoTreeNode[] = basePoints.map((bp, idx) => {
      // Mesophication shifts borderline midstory ECM nodes toward AM Sugar Maple
      let useEcm = bp.preferEcm;
      if (mesophication >= 70 && bp.stratum === 'Midstory' && bp.seedVal > 0.45) {
        useEcm = false;
      } else if (mesophication <= 28 && bp.stratum === 'Regenerating Sapling') {
        useEcm = true;
      }

      const pool = useEcm ? ecmPool : amPool;
      const speciesId = pool[idx % pool.length];
      const species = getSpeciesById(speciesId);

      return {
        id: bp.id,
        countyFips: county.fips,
        countyName: county.name,
        regionId: county.regionId,
        speciesId: species.id,
        species,
        guild: species.guild,
        stratum: bp.stratum,
        x: bp.x,
        y: bp.y,
        dbhInches: bp.dbhInches,
        isHub: false,
        degree: 0,
        carbonFluxGrams: 0,
        nitrogenUptakeMg: 0,
        phosphorusUptakeMg: 0,
        waterTransferLiters: 0,
      };
    });

    // Build hyphal connections inside each county (proportional to local canopy continuity),
    // keeping only each tree's strongest nearest partners so dense counties remain legible.
    const reachScale = 0.72 + (county.canopyCoverPct / 100) * 0.55;
    const ecmReach = (24 - mesophication * 0.04 + thinning * 0.07) * reachScale;
    const amReach = (21 + mesophication * 0.04) * reachScale;
    const jugloneReach = 17;

    const candidateSymbiotic: Array<{ edge: GeoHyphalEdge; dist: number; src: GeoTreeNode; tgt: GeoTreeNode }> = [];

    for (let i = 0; i < countyNodes.length; i++) {
      for (let j = i + 1; j < countyNodes.length; j++) {
        const a = countyNodes[i];
        const b = countyNodes[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);

        if (a.guild === b.guild) {
          const reach = a.guild === 'ECM' ? ecmReach : amReach;
          if (dist <= reach) {
            const [src, tgt] = a.dbhInches >= b.dbhInches ? [a, b] : [b, a];
            const prox = clamp(1 - dist / (reach * 1.12), 0.25, 1);

            if (src.guild === 'ECM') {
              const mesoPenalty = clamp(1 - (mesophication / 100) * 0.38, 0.45, 1);
              const strength = round1(clamp(prox * mesoPenalty, 0.18, 1));
              const isSapling = tgt.stratum === 'Regenerating Sapling';
              const carbonTransfer = round1((isSapling ? 44 : 29) * strength * (1 + thinning * 0.008));
              const nitrogenTransfer = round1(18.2 * strength * (1 - drought * 0.15));
              const phosphorusTransfer = round1(6.6 * strength);
              const waterSignalFlux = round1((8.0 + drought * 18.5) * strength);
              const taxon =
                drought >= 0.5
                  ? 'Cenococcum geophilum'
                  : src.species.fungalPartners[0] ?? 'Russula spp.';

              candidateSymbiotic.push({
                dist,
                src,
                tgt,
                edge: {
                  id: `${src.id}-${tgt.id}`,
                  sourceId: src.id,
                  targetId: tgt.id,
                  countyFips: county.fips,
                  guild: 'ECM',
                  fungalTaxon: taxon,
                  strength,
                  carbonTransfer,
                  nitrogenTransfer,
                  phosphorusTransfer,
                  waterSignalFlux,
                  status: mesophication >= 75 || drought >= 0.8 ? 'Stressed' : 'Active',
                  description: isSapling
                    ? `${src.species.commonName} hub in ${county.name} County subsidizes regenerating ${tgt.species.commonName} via ${taxon} hyphae.`
                    : `Ectomycorrhizal bridge (${taxon}) connects ${src.species.commonName} and ${tgt.species.commonName} across ${county.name} County.`,
                },
              });
            } else {
              const droughtPenalty = clamp(1 - drought * 0.42, 0.35, 1);
              const strength = round1(clamp(prox * droughtPenalty, 0.18, 1));
              const carbonTransfer = round1(11.8 * strength);
              const nitrogenTransfer = round1(25.4 * strength * (0.9 + mesophication * 0.004));
              const phosphorusTransfer = round1(14.2 * strength);
              const waterSignalFlux = round1((4.8 + drought * 6.0) * strength);
              const taxon = src.species.fungalPartners[0] ?? 'Rhizophagus irregularis';

              candidateSymbiotic.push({
                dist,
                src,
                tgt,
                edge: {
                  id: `${src.id}-${tgt.id}`,
                  sourceId: src.id,
                  targetId: tgt.id,
                  countyFips: county.fips,
                  guild: 'AM',
                  fungalTaxon: taxon,
                  strength,
                  carbonTransfer,
                  nitrogenTransfer,
                  phosphorusTransfer,
                  waterSignalFlux,
                  status: drought >= 0.6 ? 'Stressed' : 'Active',
                  description: `Arbuscular mycorrhizal web (${taxon}) cycles inorganic nitrate & phosphorus between ${src.species.commonName} and ${tgt.species.commonName} in ${county.name} County.`,
                },
              });
            }
          }
        } else {
          const walnut = a.species.allelopathic ? a : b.species.allelopathic ? b : null;
          const neighbor = walnut === a ? b : a;
          if (walnut && dist <= jugloneReach && neighbor.speciesId !== 'white-oak') {
            edges.push({
              id: `${walnut.id}-${neighbor.id}-juglone`,
              sourceId: walnut.id,
              targetId: neighbor.id,
              countyFips: county.fips,
              guild: 'Allelopathy',
              fungalTaxon: 'Juglone root exudate',
              strength: round1(clamp(1 - dist / jugloneReach, 0.2, 0.72)),
              carbonTransfer: 0,
              nitrogenTransfer: 0,
              phosphorusTransfer: 0,
              waterSignalFlux: 0,
              status: 'Inhibitory',
              description: `Black Walnut exudes juglone in ${county.name} County, suppressing competing ${neighbor.species.commonName} fine roots.`,
            });
          }
        }
      }
    }

    // Prioritize nearest, strongest symbiotic links while capping local degree (3 normal / 4 hub)
    candidateSymbiotic.sort((x, y) => x.dist - y.dist);
    const localDeg = new Map<string, number>();
    for (const item of candidateSymbiotic) {
      const srcLimit = item.src.stratum === 'Canopy Hub' ? 4 : 3;
      const tgtLimit = item.tgt.stratum === 'Canopy Hub' ? 4 : 3;
      const srcDeg = localDeg.get(item.src.id) ?? 0;
      const tgtDeg = localDeg.get(item.tgt.id) ?? 0;
      if (srcDeg >= srcLimit || tgtDeg >= tgtLimit) continue;
      localDeg.set(item.src.id, srcDeg + 1);
      localDeg.set(item.tgt.id, tgtDeg + 1);
      edges.push(item.edge);
    }

    nodes.push(...countyNodes);
  }

  // Also link nearby cross-county border trees of the same guild for continuous forest stands (e.g. Brown-Monroe-Lawrence)
  const crossBorderReach = 18;
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    if (a.stratum !== 'Canopy Hub' && a.stratum !== 'Co-Dominant') continue;
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j];
      if (a.countyFips === b.countyFips || a.guild !== b.guild) continue;
      if (Math.abs(a.x - b.x) > crossBorderReach || Math.abs(a.y - b.y) > crossBorderReach) continue;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist <= crossBorderReach) {
        const [src, tgt] = a.dbhInches >= b.dbhInches ? [a, b] : [b, a];
        const strength = round1(clamp(1 - dist / (crossBorderReach * 1.15), 0.25, 0.85));
        const taxon =
          src.guild === 'ECM'
            ? src.species.fungalPartners[0] ?? 'Russula spp.'
            : src.species.fungalPartners[0] ?? 'Rhizophagus irregularis';
        edges.push({
          id: `x-${src.id}-${tgt.id}`,
          sourceId: src.id,
          targetId: tgt.id,
          countyFips: src.countyFips,
          guild: src.guild,
          fungalTaxon: taxon,
          strength,
          carbonTransfer: round1((src.guild === 'ECM' ? 28 : 11) * strength),
          nitrogenTransfer: round1((src.guild === 'ECM' ? 17 : 23) * strength),
          phosphorusTransfer: round1((src.guild === 'ECM' ? 6 : 13) * strength),
          waterSignalFlux: round1((8 + drought * 14) * strength),
          status: 'Active',
          description: `Cross-county ${src.guild} corridor (${taxon}) connecting ${src.countyName} and ${tgt.countyName} canopy stands.`,
        });
      }
    }
  }

  // Tally degree, hub centrality, and flux metrics per node
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  for (const edge of edges) {
    if (edge.guild === 'Allelopathy') continue;
    const src = nodeMap.get(edge.sourceId);
    const tgt = nodeMap.get(edge.targetId);
    if (!src || !tgt) continue;
    src.degree += 1;
    tgt.degree += 1;
    src.carbonFluxGrams = round1(src.carbonFluxGrams + edge.carbonTransfer);
    tgt.carbonFluxGrams = round1(tgt.carbonFluxGrams - edge.carbonTransfer * 0.65);
    src.nitrogenUptakeMg = round1(src.nitrogenUptakeMg + edge.nitrogenTransfer);
    tgt.nitrogenUptakeMg = round1(tgt.nitrogenUptakeMg + edge.nitrogenTransfer * 0.85);
    src.phosphorusUptakeMg = round1(src.phosphorusUptakeMg + edge.phosphorusTransfer);
    tgt.phosphorusUptakeMg = round1(tgt.phosphorusUptakeMg + edge.phosphorusTransfer * 0.85);
    src.waterTransferLiters = round1(src.waterTransferLiters + edge.waterSignalFlux);
    tgt.waterTransferLiters = round1(tgt.waterTransferLiters + edge.waterSignalFlux * 0.7);
  }

  for (const node of nodes) {
    node.isHub = node.guild === 'ECM' && node.dbhInches >= 25 && node.degree >= 2;
  }

  return { nodes, edges };
}

export function filterGeoEdges(
  edges: GeoHyphalEdge[],
  guildFilter: 'all' | FungalGuild,
  nutrientLayer: NutrientLayer
): GeoHyphalEdge[] {
  return edges.filter((edge) => {
    if (guildFilter !== 'all' && edge.guild !== guildFilter) return false;
    if (nutrientLayer === 'all') return true;
    if (edge.guild === 'Allelopathy') return false;
    if (nutrientLayer === 'carbon') return edge.carbonTransfer >= 10;
    if (nutrientLayer === 'nitrogen') return edge.nitrogenTransfer >= 10;
    if (nutrientLayer === 'phosphorus') return edge.phosphorusTransfer >= 5;
    if (nutrientLayer === 'water') return edge.waterSignalFlux >= 6;
    return true;
  });
}

/**
 * Selects counties whose bounding boxes intersect the current zoomed map viewport (with margin)
 * so Tier-3 detailed tree & fungal networks render smoothly at 60fps.
 */
export function getViewportCounties(
  counties: ProjectedCounty[],
  viewBox: { x: number; y: number; w: number; h: number }
): ProjectedCounty[] {
  const pad = 14;
  const minX = viewBox.x - pad;
  const maxX = viewBox.x + viewBox.w + pad;
  const minY = viewBox.y - pad;
  const maxY = viewBox.y + viewBox.h + pad;

  return counties.filter((c) => {
    const [[cx0, cy0], [cx1, cy1]] = c.bounds;
    return cx1 >= minX && cx0 <= maxX && cy1 >= minY && cy0 <= maxY;
  });
}
