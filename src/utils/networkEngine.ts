import {
  FungalGuild,
  INDIANA_REGIONS,
  NutrientLayer,
  RegionId,
  SpeciesProfile,
  TreeStratum,
  getRegionById,
  getSpeciesById,
} from '../data/indianaForestData';

export interface SimulationParams {
  mesophicationPressure: number; // 0 to 100
  droughtStress: number; // 0.0 to 1.0
  thinningIntensity: number; // 0 to 40 (%)
}

export interface StandTreeNode {
  id: string;
  label: string;
  speciesId: string;
  species: SpeciesProfile;
  guild: FungalGuild;
  stratum: TreeStratum;
  x: number; // SVG 0..760
  y: number; // SVG 0..480
  dbhInches: number;
  canopyRadius: number;
  isHub: boolean;
  degree: number;
  carbonFluxGrams: number; // positive = net donor, negative = net receiver
  nitrogenUptakeMg: number;
  phosphorusUptakeMg: number;
  waterTransferLiters: number;
  suppressedByThinning: boolean;
}

export interface HyphalConnection {
  id: string;
  sourceId: string;
  targetId: string;
  guild: FungalGuild | 'Allelopathy';
  fungalTaxon: string;
  primaryFlow: 'carbon' | 'nitrogen' | 'phosphorus' | 'water' | 'juglone';
  strength: number; // 0.1 to 1.0
  carbonTransfer: number; // g C / m^2 / yr equivalent
  nitrogenTransfer: number; // mg N / kg soil
  phosphorusTransfer: number; // mg P / kg soil
  waterSignalFlux: number; // L / wk hydraulic + defense signal index
  status: 'Active' | 'Stressed' | 'Inhibitory';
  description: string;
}

export interface StandNetworkModel {
  regionId: RegionId;
  nodes: StandTreeNode[];
  edges: HyphalConnection[];
  metrics: {
    effectiveCanopyPct: number;
    ecmNodeSharePct: number;
    amNodeSharePct: number;
    activeHyphalLinks: number;
    networkDensityPct: number;
    soilCarbonStabilityPct: number;
    organicNitrogenRetentionPct: number;
    nitrificationRiskLabel: 'Stable Organic N' | 'Transitional Mixed Cycle' | 'Elevated Nitrate Loss';
    nitrificationRiskSeverity: 'nominal' | 'caution' | 'alert';
    oakSeedlingSurvivalPct: number;
  };
}

interface StandTemplateSlot {
  id: string;
  x: number;
  y: number;
  dbhInches: number;
  stratum: TreeStratum;
  role: 'ecm-hub' | 'ecm-codom' | 'ecm-sapling' | 'am-canopy' | 'am-midstory' | 'riparian';
}

// Deterministic spatial plot coordinates inside 760 x 480 viewport (well padded from edges)
const STAND_SLOTS: StandTemplateSlot[] = [
  { id: 't1', x: 225, y: 178, dbhInches: 34, stratum: 'Canopy Hub', role: 'ecm-hub' },
  { id: 't2', x: 470, y: 205, dbhInches: 31, stratum: 'Canopy Hub', role: 'ecm-hub' },
  { id: 't3', x: 348, y: 318, dbhInches: 28, stratum: 'Canopy Hub', role: 'ecm-hub' },
  { id: 't4', x: 120, y: 112, dbhInches: 22, stratum: 'Co-Dominant', role: 'ecm-codom' },
  { id: 't5', x: 356, y: 102, dbhInches: 26, stratum: 'Co-Dominant', role: 'am-canopy' },
  { id: 't6', x: 604, y: 120, dbhInches: 24, stratum: 'Co-Dominant', role: 'ecm-codom' },
  { id: 't7', x: 132, y: 284, dbhInches: 19, stratum: 'Midstory', role: 'am-midstory' },
  { id: 't8', x: 264, y: 266, dbhInches: 6, stratum: 'Regenerating Sapling', role: 'ecm-sapling' },
  { id: 't9', x: 378, y: 214, dbhInches: 14, stratum: 'Midstory', role: 'am-midstory' },
  { id: 't10', x: 562, y: 294, dbhInches: 21, stratum: 'Co-Dominant', role: 'am-canopy' },
  { id: 't11', x: 444, y: 368, dbhInches: 7, stratum: 'Regenerating Sapling', role: 'ecm-sapling' },
  { id: 't12', x: 212, y: 386, dbhInches: 23, stratum: 'Co-Dominant', role: 'riparian' },
  { id: 't13', x: 642, y: 214, dbhInches: 16, stratum: 'Midstory', role: 'am-midstory' },
  { id: 't14', x: 526, y: 98, dbhInches: 13, stratum: 'Midstory', role: 'ecm-codom' },
  { id: 't15', x: 102, y: 392, dbhInches: 25, stratum: 'Co-Dominant', role: 'riparian' },
];

const REGION_ROLE_SPECIES: Record<
  RegionId,
  Record<StandTemplateSlot['role'], string[]>
> = {
  knobs: {
    'ecm-hub': ['white-oak', 'northern-red-oak', 'shagbark-hickory'],
    'ecm-codom': ['northern-red-oak', 'shagbark-hickory', 'american-beech'],
    'ecm-sapling': ['white-oak', 'northern-red-oak'],
    'am-canopy': ['tulip-poplar', 'sugar-maple'],
    'am-midstory': ['sugar-maple', 'sugar-maple', 'tulip-poplar'],
    riparian: ['black-walnut', 'american-sycamore'],
  },
  'lower-wabash': {
    'ecm-hub': ['white-oak', 'shagbark-hickory', 'northern-red-oak'],
    'ecm-codom': ['northern-red-oak', 'american-beech', 'shagbark-hickory'],
    'ecm-sapling': ['white-oak', 'shagbark-hickory'],
    'am-canopy': ['tulip-poplar', 'black-walnut'],
    'am-midstory': ['sugar-maple', 'black-walnut', 'tulip-poplar'],
    riparian: ['american-sycamore', 'black-walnut'],
  },
  'upland-flats': {
    'ecm-hub': ['shagbark-hickory', 'white-oak', 'northern-red-oak'],
    'ecm-codom': ['american-beech', 'shagbark-hickory', 'white-oak'],
    'ecm-sapling': ['white-oak', 'shagbark-hickory'],
    'am-canopy': ['tulip-poplar', 'sugar-maple'],
    'am-midstory': ['sugar-maple', 'sugar-maple', 'sugar-maple'],
    riparian: ['american-sycamore', 'black-walnut'],
  },
  northern: {
    'ecm-hub': ['white-oak', 'northern-red-oak', 'shagbark-hickory'],
    'ecm-codom': ['american-beech', 'northern-red-oak', 'shagbark-hickory'],
    'ecm-sapling': ['northern-red-oak', 'white-oak'],
    'am-canopy': ['sugar-maple', 'tulip-poplar'],
    'am-midstory': ['sugar-maple', 'sugar-maple', 'black-walnut'],
    riparian: ['american-sycamore', 'black-walnut'],
  },
};

export function getDefaultParamsForRegion(regionId: RegionId): SimulationParams {
  const region = getRegionById(regionId);
  return {
    mesophicationPressure: region.baselineMesophication,
    droughtStress: region.baselineDrought,
    thinningIntensity: 0,
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Computes the complete Indiana forest stand & mycorrhizal network state
 * from USFS FIA regional baselines and IU Phillips Lab MANE dynamics.
 */
export function buildStandNetwork(
  regionId: RegionId,
  params: SimulationParams
): StandNetworkModel {
  const region = getRegionById(regionId);
  const roleMap = REGION_ROLE_SPECIES[regionId];

  const mesophication = clamp(params.mesophicationPressure, 0, 100);
  const drought = clamp(params.droughtStress, 0, 1);
  const thinning = clamp(params.thinningIntensity, 0, 40);

  const roleCounters: Record<StandTemplateSlot['role'], number> = {
    'ecm-hub': 0,
    'ecm-codom': 0,
    'ecm-sapling': 0,
    'am-canopy': 0,
    'am-midstory': 0,
    riparian: 0,
  };

  // Build nodes; under high mesophication (>=70), some ECM mid/codom slots transition to Sugar Maple
  // Under shelterwood thinning (>=20), invasive/dense AM midstory stems are thinned to open light for oaks
  const nodes: StandTreeNode[] = STAND_SLOTS.map((slot) => {
    const idx = roleCounters[slot.role]++;
    const pool = roleMap[slot.role];
    let speciesId = pool[idx % pool.length];

    // Mesophication ecological shift: shade-tolerant Sugar Maple replaces upland ECM co-dominants
    if (mesophication >= 72 && slot.id === 't14') {
      speciesId = 'sugar-maple';
    }
    if (mesophication >= 84 && slot.id === 't6' && regionId !== 'knobs') {
      speciesId = 'sugar-maple';
    }
    // Under low mesophication (prescribed fire <= 30), extra oak sapling recruitment replaces a maple midstory slot
    if (mesophication <= 30 && slot.id === 't13') {
      speciesId = 'white-oak';
    }

    const species = getSpeciesById(speciesId);
    const suppressedByThinning =
      thinning >= 18 && slot.role === 'am-midstory' && (slot.id === 't9' || (thinning >= 28 && slot.id === 't7'));

    const canopyRadius = Math.round(14 + Math.sqrt(slot.dbhInches) * 5.2);

    return {
      id: slot.id,
      label: `${species.commonName} #${slot.id.slice(1)}`,
      speciesId: species.id,
      species,
      guild: species.guild,
      stratum: slot.stratum,
      x: slot.x,
      y: slot.y,
      dbhInches: slot.dbhInches,
      canopyRadius,
      isHub: false,
      degree: 0,
      carbonFluxGrams: 0,
      nitrogenUptakeMg: 0,
      phosphorusUptakeMg: 0,
      waterTransferLiters: 0,
      suppressedByThinning,
    };
  });

  const activeNodes = nodes.filter((n) => !n.suppressedByThinning);
  const edges: HyphalConnection[] = [];

  // Maximum rhizosphere hyphal reach depends on guild (ECM hyphal mats extend further than AM webs)
  const ecmReach = 245 - mesophication * 0.45 + thinning * 0.6;
  const amReach = 205 + mesophication * 0.45;
  const jugloneReach = 165;

  for (let i = 0; i < activeNodes.length; i++) {
    for (let j = i + 1; j < activeNodes.length; j++) {
      const a = activeNodes[i];
      const b = activeNodes[j];
      const dist = distance(a, b);

      // Direct guild-compatible mycorrhizal bridge (ECM-ECM or AM-AM)
      if (a.guild === b.guild) {
        const reach = a.guild === 'ECM' ? ecmReach : amReach;
        if (dist <= reach) {
          // Order source -> target from larger/older tree (carbon donor) to smaller/shaded tree (sink)
          const [source, target] = a.dbhInches >= b.dbhInches ? [a, b] : [b, a];
          const proximityFactor = clamp(1 - dist / (reach * 1.15), 0.22, 1);

          if (source.guild === 'ECM') {
            // ECM thrives in low-mesophication soils; drought increases hydraulic lift & defense signaling
            const mesoPenalty = clamp(1 - (mesophication / 100) * 0.42, 0.45, 1.05);
            const strength = round1(clamp(proximityFactor * mesoPenalty * (source.stratum === 'Canopy Hub' ? 1.18 : 0.95), 0.15, 1));
            const isSaplingLink = target.stratum === 'Regenerating Sapling';

            const carbonTransfer = round1(
              (isSaplingLink ? 46 : 31) * strength * (1 + thinning * 0.008)
            );
            const nitrogenTransfer = round1(18.5 * strength * (1 - drought * 0.15));
            const phosphorusTransfer = round1(6.8 * strength);
            const waterSignalFlux = round1(
              (8.2 + drought * 19.5) * strength * (source.species.droughtTolerance === 'High' ? 1.25 : 0.85)
            );

            const primaryFlow: HyphalConnection['primaryFlow'] =
              drought >= 0.55 ? 'water' : isSaplingLink ? 'carbon' : 'nitrogen';

            const taxon =
              drought >= 0.5
                ? 'Cenococcum geophilum'
                : source.species.fungalPartners[0] ?? 'Russula spp.';

            edges.push({
              id: `${source.id}-${target.id}`,
              sourceId: source.id,
              targetId: target.id,
              guild: 'ECM',
              fungalTaxon: taxon,
              primaryFlow,
              strength,
              carbonTransfer,
              nitrogenTransfer,
              phosphorusTransfer,
              waterSignalFlux,
              status: mesophication >= 75 || drought >= 0.8 ? 'Stressed' : 'Active',
              description: isSaplingLink
                ? `${source.species.commonName} hub subsidizes shaded ${target.species.commonName} sapling with photosynthetic carbon and organic nitrogen via ${taxon} hyphae.`
                : `Shared ectomycorrhizal mantle (${taxon}) links ${source.species.commonName} and ${target.species.commonName}, mining organic N and redistributing subsoil moisture.`,
            });
          } else {
            // AM guild: faster inorganic N/P turnover, sensitive to severe drought
            const droughtPenalty = clamp(1 - drought * 0.45, 0.35, 1);
            const strength = round1(clamp(proximityFactor * droughtPenalty * (0.85 + mesophication * 0.003), 0.15, 1));

            const carbonTransfer = round1(12.4 * strength);
            const nitrogenTransfer = round1(26.2 * strength * (0.9 + mesophication * 0.004));
            const phosphorusTransfer = round1(14.8 * strength);
            const waterSignalFlux = round1((5.0 + drought * 6.5) * strength);

            const primaryFlow: HyphalConnection['primaryFlow'] =
              phosphorusTransfer > 10 ? 'phosphorus' : 'nitrogen';
            const taxon = source.species.fungalPartners[0] ?? 'Rhizophagus irregularis';

            edges.push({
              id: `${source.id}-${target.id}`,
              sourceId: source.id,
              targetId: target.id,
              guild: 'AM',
              fungalTaxon: taxon,
              primaryFlow,
              strength,
              carbonTransfer,
              nitrogenTransfer,
              phosphorusTransfer,
              waterSignalFlux,
              status: drought >= 0.6 ? 'Stressed' : 'Active',
              description: `Arbuscular hyphal web (${taxon}) accelerates inorganic nitrate and dissolved phosphorus uptake between ${source.species.commonName} and ${target.species.commonName}.`,
            });
          }
        }
      } else {
        // Cross-guild Black Walnut juglone allelopathic rhizosphere interaction
        const walnut = a.species.allelopathic ? a : b.species.allelopathic ? b : null;
        const neighbor = walnut === a ? b : a;
        if (walnut && dist <= jugloneReach && neighbor.speciesId !== 'white-oak') {
          edges.push({
            id: `${walnut.id}-${neighbor.id}-juglone`,
            sourceId: walnut.id,
            targetId: neighbor.id,
            guild: 'Allelopathy',
            fungalTaxon: 'Juglone root exudate (allelopathy)',
            primaryFlow: 'juglone',
            strength: round1(clamp(1 - dist / jugloneReach, 0.2, 0.75)),
            carbonTransfer: 0,
            nitrogenTransfer: 0,
            phosphorusTransfer: 0,
            waterSignalFlux: 0,
            status: 'Inhibitory',
            description: `${walnut.species.commonName} exudes juglone into the rhizosphere, suppressing competing ${neighbor.species.commonName} fine root respiration.`,
          });
        }
      }
    }
  }

  // Compute node degree, hub centrality, and aggregated nutrient metrics
  const nodeMap = new Map<string, StandTreeNode>(nodes.map((n) => [n.id, n]));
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

  for (const node of activeNodes) {
    node.isHub = node.degree >= 3 && node.dbhInches >= 24 && node.guild === 'ECM';
  }

  const ecmNodes = activeNodes.filter((n) => n.guild === 'ECM');
  const amNodes = activeNodes.filter((n) => n.guild === 'AM');
  const ecmNodeSharePct = activeNodes.length
    ? Math.round((ecmNodes.length / activeNodes.length) * 100)
    : 0;
  const amNodeSharePct = 100 - ecmNodeSharePct;

  const symbioticEdges = edges.filter((e) => e.guild !== 'Allelopathy');
  const maxPossibleEdges =
    activeNodes.length > 1 ? (activeNodes.length * (activeNodes.length - 1)) / 2 : 1;
  const networkDensityPct = round1(clamp((symbioticEdges.length / maxPossibleEdges) * 100, 0, 100));

  // MANE biogeochemical model (Phillips Lab IU):
  // Higher ECM share & lower mesophication -> higher recalcitrant soil carbon stability & organic N retention
  const ecmEdgeCount = symbioticEdges.filter((e) => e.guild === 'ECM').length;
  const ecmConnectivityRatio =
    symbioticEdges.length > 0 ? ecmEdgeCount / symbioticEdges.length : 0;

  const soilCarbonStabilityPct = Math.round(
    clamp(
      34 +
        ecmConnectivityRatio * 42 +
        (100 - mesophication) * 0.22 -
        drought * 11 +
        (region.ecmCanopySharePct - 50) * 0.25,
      18,
      96
    )
  );

  const organicNitrogenRetentionPct = Math.round(
    clamp(
      30 +
        ecmConnectivityRatio * 44 +
        (100 - mesophication) * 0.26 -
        drought * 8,
      16,
      95
    )
  );

  let nitrificationRiskLabel: StandNetworkModel['metrics']['nitrificationRiskLabel'] =
    'Stable Organic N';
  let nitrificationRiskSeverity: StandNetworkModel['metrics']['nitrificationRiskSeverity'] =
    'nominal';

  if (organicNitrogenRetentionPct < 52) {
    nitrificationRiskLabel = 'Elevated Nitrate Loss';
    nitrificationRiskSeverity = 'alert';
  } else if (organicNitrogenRetentionPct < 70) {
    nitrificationRiskLabel = 'Transitional Mixed Cycle';
    nitrificationRiskSeverity = 'caution';
  }

  // Oak seedling survival responds positively to moderate shelterwood thinning & low mesophication,
  // and benefits from intact ECM hub connections
  const saplingLinks = symbioticEdges.filter((e) => {
    const tgt = nodeMap.get(e.targetId);
    return e.guild === 'ECM' && tgt?.stratum === 'Regenerating Sapling';
  }).length;

  const oakSeedlingSurvivalPct = Math.round(
    clamp(
      24 +
        (100 - mesophication) * 0.45 +
        thinning * 0.65 +
        saplingLinks * 5.5 -
        drought * 18,
      8,
      96
    )
  );

  const effectiveCanopyPct = round1(
    clamp(region.canopyCoverPct * (1 - thinning * 0.0045), 6, 95)
  );

  return {
    regionId,
    nodes,
    edges,
    metrics: {
      effectiveCanopyPct,
      ecmNodeSharePct,
      amNodeSharePct,
      activeHyphalLinks: symbioticEdges.length,
      networkDensityPct,
      soilCarbonStabilityPct,
      organicNitrogenRetentionPct,
      nitrificationRiskLabel,
      nitrificationRiskSeverity,
      oakSeedlingSurvivalPct,
    },
  };
}

export function filterNetworkEdges(
  edges: HyphalConnection[],
  guildFilter: 'all' | FungalGuild,
  nutrientLayer: NutrientLayer
): HyphalConnection[] {
  return edges.filter((edge) => {
    if (guildFilter !== 'all') {
      if (edge.guild !== guildFilter) return false;
    }
    if (nutrientLayer === 'all') return true;
    if (edge.guild === 'Allelopathy') return false;
    if (nutrientLayer === 'carbon') return edge.carbonTransfer >= 10;
    if (nutrientLayer === 'nitrogen') return edge.nitrogenTransfer >= 10;
    if (nutrientLayer === 'phosphorus') return edge.phosphorusTransfer >= 5;
    if (nutrientLayer === 'water') return edge.waterSignalFlux >= 6;
    return true;
  });
}

export function getEdgeLayerMetric(
  edge: HyphalConnection,
  layer: NutrientLayer
): { value: string; label: string } {
  if (edge.guild === 'Allelopathy') {
    return { value: `${Math.round(edge.strength * 100)}%`, label: 'Juglone suppression' };
  }
  switch (layer) {
    case 'carbon':
      return { value: `${edge.carbonTransfer.toFixed(1)} g/m²`, label: 'Carbon transfer' };
    case 'nitrogen':
      return { value: `${edge.nitrogenTransfer.toFixed(1)} mg/kg`, label: 'Nitrogen flux' };
    case 'phosphorus':
      return { value: `${edge.phosphorusTransfer.toFixed(1)} mg/kg`, label: 'Phosphorus uptake' };
    case 'water':
      return { value: `${edge.waterSignalFlux.toFixed(1)} L/wk`, label: 'Water & signal' };
    default:
      return {
        value: `${Math.round(edge.strength * 100)}%`,
        label: edge.guild === 'ECM' ? 'ECM conductance' : 'AM conductance',
      };
  }
}

export function generateRegionalCsvReport(
  regionId: RegionId,
  params: SimulationParams
): string {
  const region = getRegionById(regionId);
  const model = buildStandNetwork(regionId, params);

  const lines: string[] = [
    '# Sylva Indiana — Regional Canopy & Mycorrhizal Network Export',
    `# FIA Survey Unit,${region.name}`,
    `# Forest Acreage,${region.forestAcres}`,
    `# Baseline Canopy Cover (%),${region.canopyCoverPct}`,
    `# Mesophication Pressure (%),${params.mesophicationPressure}`,
    `# Drought Stress Index,${params.droughtStress.toFixed(2)}`,
    `# Shelterwood Thinning (%),${params.thinningIntensity}`,
    `# Soil Carbon Stability (%),${model.metrics.soilCarbonStabilityPct}`,
    `# Organic N Retention (%),${model.metrics.organicNitrogenRetentionPct}`,
    `# Nitrogen Cycle State,${model.metrics.nitrificationRiskLabel}`,
    '',
    'Node ID,Species,Scientific Name,Guild,Stratum,DBH (in),Degree,Hub Status,Net Carbon Flux (g/m2),Nitrogen Uptake (mg/kg),Phosphorus Uptake (mg/kg),Water Signal Flux (L/wk)',
  ];

  for (const node of model.nodes) {
    if (node.suppressedByThinning) continue;
    lines.push(
      [
        node.id,
        `"${node.species.commonName}"`,
        `"${node.species.scientificName}"`,
        node.guild,
        `"${node.stratum}"`,
        node.dbhInches,
        node.degree,
        node.isHub ? 'Keystone Hub' : 'Standard',
        node.carbonFluxGrams,
        node.nitrogenUptakeMg,
        node.phosphorusUptakeMg,
        node.waterTransferLiters,
      ].join(',')
    );
  }

  return lines.join('\n');
}

export function computeStatewideSummary() {
  const totalAcres = INDIANA_REGIONS.reduce((sum, r) => sum + r.forestAcres, 0);
  const weightedCanopy = round1(
    INDIANA_REGIONS.reduce((sum, r) => sum + r.canopyCoverPct * (r.stateForestSharePct / 100), 0)
  );
  return {
    totalAcres,
    weightedCanopy,
    unitCount: INDIANA_REGIONS.length,
  };
}
