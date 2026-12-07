import {
  FungalGuild,
  RegionId,
  SpeciesProfile,
  TreeStratum,
  getRegionById,
  getSpeciesById,
} from '../data/indianaForestData';
import { IndianaCountyRecord } from '../data/indianaCountiesData';
import { SimulationParams } from './networkEngine';

export type MicroSeason = 'spring-flush' | 'summer-drought' | 'autumn-mast';

export interface FungalColonizationShare {
  taxon: string;
  sharePct: number;
  role: string;
}

export interface MicroTree {
  id: string;
  tag: string;
  speciesId: string;
  species: SpeciesProfile;
  guild: FungalGuild;
  stratum: TreeStratum;
  /** Position in meters inside the 30m x 30m sample plot (0..30) */
  xMeters: number;
  yMeters: number;
  /** Stem diameter at breast height (inches) */
  dbhInches: number;
  /** Estimated age in years (allometric estimate from Indiana FIA growth rates) */
  ageYears: number;
  /** Total tree height (feet) */
  heightFeet: number;
  /** Crown radius in meters for top-down canopy drip-line rendering */
  crownRadiusMeters: number;
  /** Lateral fine-root exploration radius in meters */
  rootRadiusMeters: number;
  /** Maximum taproot / structural rooting depth in meters */
  rootDepthMeters: number;
  /** Leaf Area Index (m2 leaf / m2 ground) */
  leafAreaIndex: number;
  /** Estimated dry aboveground biomass (lbs) */
  biomassLbs: number;
  /** Annual carbon sequestration rate (kg C / yr) */
  annualCarbonKg: number;
  /** Percent of fine root tips colonized by mycorrhizal fungi */
  rootColonizationPct: number;
  /** Estimated extraradical hyphal length density (km / m2 soil) */
  hyphalDensityKmPerM2: number;
  /** Rhizosphere soil pH */
  rhizospherePh: number;
  /** Litter C:N ratio */
  litterCnRatio: number;
  /** Breakdown of active fungal species colonizing this specific tree (sums to 100%) */
  fungalMicrobiome: FungalColonizationShare[];
  isHub: boolean;
  degree: number;
  netCarbonGramsWk: number;
  nitrogenUptakeMg: number;
  phosphorusUptakeMg: number;
  waterTransferLitersWk: number;
  healthStatus: 'Thriving' | 'Balanced' | 'Stressed';
  plainEnglishRole: string;
}

export interface MicroHyphalLink {
  id: string;
  sourceId: string;
  targetId: string;
  guild: FungalGuild | 'Allelopathy';
  distanceMeters: number;
  fungalTaxon: string;
  soilHorizonDepthCm: number;
  strength: number;
  carbonGramsWk: number;
  nitrogenMgKg: number;
  phosphorusMgKg: number;
  waterLitersWk: number;
  directionLabel: string;
  mechanismPlain: string;
  status: 'Active' | 'Stressed' | 'Inhibitory';
}

export interface SoilHorizonSummary {
  code: 'O' | 'A' | 'B' | 'C';
  name: string;
  depthRange: string;
  composition: string;
  fungalActivity: string;
}

export interface MicroPlotDataset {
  countyFips: string;
  countyName: string;
  regionId: RegionId;
  plotLabel: string;
  plotSizeMeters: number;
  season: MicroSeason;
  elevationFeet: number;
  soilSeries: string;
  meanSoilPh: number;
  organicMatterPct: number;
  soilMoisturePct: number;
  trees: MicroTree[];
  links: MicroHyphalLink[];
  horizons: SoilHorizonSummary[];
}

export const PLOT_SIZE_METERS = 30;

const FUNGAL_ROLES: Record<string, string> = {
  'Russula spp.': 'Breaks down oak leaf litter & trades organic nitrogen for sugars',
  'Cenococcum geophilum': 'Melanized drought-hardy hyphae that resist summer soil drying',
  'Cortinarius spp.': 'Enzymatic miner of stubborn organic nitrogen in acidic forest soils',
  'Lactarius spp.': 'Long-distance hyphal cords bridging mature oaks to shaded seedlings',
  'Boletus spp.': 'Deep soil foraging & high-volume carbon-to-mineral exchange',
  'Amanita spp.': 'Rapid seasonal nutrient capture in upland hardwood stands',
  'Scleroderma spp.': 'Colonizes dry clay-loam ridges & disturbed oak sites',
  'Pisolithus spp.': 'Deep-root stress specialist on shallow sandstone soils',
  'Tuber spp.': 'Fine-root tip symbiosis enhancing calcium & water absorption',
  'Rhizophagus irregularis': 'Fast arbuscular web cycling inorganic phosphorus & nitrate',
  'Glomus spp.': 'High-turnover mineral uptake inside fertile loamy topsoils',
  'Funneliformis mosseae': 'Rapid fine-root colonization supporting fast-growing AM crowns',
  'Acaulospora spp.': 'Tolerates slightly acidic silt-loam forest floors',
  'Claroideoglomus spp.': 'Floodplain-adapted phosphorus scavenging hyphae',
};

const SOIL_SERIES_BY_REGION: Record<RegionId, { series: string; elevBase: number }> = {
  knobs: { series: 'Wellston–Berks Silt Loam (Sandstone Ridge)', elevBase: 820 },
  'lower-wabash': { series: 'Wakeland–Stendal Alluvial Silt Loam', elevBase: 445 },
  'upland-flats': { series: 'Avonburg–Cobbsfork Till Silt Loam', elevBase: 865 },
  northern: { series: 'Miami–Crosby Glacial Till Loam', elevBase: 760 },
};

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

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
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

const ECM_ORDER: Record<RegionId, string[]> = {
  knobs: ['white-oak', 'northern-red-oak', 'shagbark-hickory', 'american-beech'],
  'lower-wabash': ['white-oak', 'shagbark-hickory', 'northern-red-oak', 'american-beech'],
  'upland-flats': ['shagbark-hickory', 'white-oak', 'american-beech', 'northern-red-oak'],
  northern: ['white-oak', 'northern-red-oak', 'american-beech', 'shagbark-hickory'],
};

const AM_ORDER: Record<RegionId, string[]> = {
  knobs: ['sugar-maple', 'tulip-poplar', 'black-walnut'],
  'lower-wabash': ['american-sycamore', 'black-walnut', 'tulip-poplar', 'sugar-maple'],
  'upland-flats': ['sugar-maple', 'tulip-poplar', 'american-sycamore', 'black-walnut'],
  northern: ['sugar-maple', 'black-walnut', 'american-sycamore', 'tulip-poplar'],
};

function buildFungalBreakdown(
  species: SpeciesProfile,
  drought: number,
  rand: () => number
): FungalColonizationShare[] {
  const taxa = species.fungalPartners.slice(0, 4);
  if (taxa.length === 0) {
    return [{ taxon: 'Russula spp.', sharePct: 100, role: FUNGAL_ROLES['Russula spp.'] }];
  }

  const rawWeights = taxa.map((taxon, idx) => {
    let w = (taxa.length - idx) * 1.15 + rand() * 0.65;
    // Cenococcum geophilum surges during dry Indiana summers
    if (taxon.includes('Cenococcum') && drought >= 0.45) {
      w += drought * 2.2;
    }
    return w;
  });

  const sum = rawWeights.reduce((a, b) => a + b, 0);
  const rounded = rawWeights.map((w) => Math.max(5, Math.round((w / sum) * 100)));
  const diff = 100 - rounded.reduce((a, b) => a + b, 0);
  rounded[0] = Math.max(5, rounded[0] + diff);

  return taxa.map((taxon, idx) => ({
    taxon,
    sharePct: rounded[idx],
    role:
      FUNGAL_ROLES[taxon] ??
      (species.guild === 'ECM'
        ? 'Forms protective sheath around fine roots to exchange soil minerals for sugars'
        : 'Extends microscopic arbuscular filaments to capture inorganic phosphorus and nitrate'),
  }));
}

function buildPlainEnglishRole(
  species: SpeciesProfile,
  stratum: TreeStratum,
  isHub: boolean,
  degree: number
): string {
  if (isHub) {
    return `Veteran "mother tree" anchor: captures full sunlight in the upper canopy and funnels excess sugars and subsoil moisture through ${degree} fungal links to nearby trees.`;
  }
  if (stratum === 'Regenerating Sapling') {
    return `Young shaded sapling relying on fungal bridges from larger ${species.guild} neighbors for bonus carbon and water until a canopy gap opens overhead.`;
  }
  if (species.allelopathic) {
    return `Produces juglone from its roots, slowing competing species within its root zone while trading phosphorus rapidly with nearby AM partners.`;
  }
  if (species.guild === 'AM') {
    return `Fast-cycling arbuscular mycorrhizal tree: its thin leaves decompose quickly into nutrient-rich humus, fueling rapid nitrogen and phosphorus turnover.`;
  }
  return `Ectomycorrhizal canopy partner whose tough, slow-decaying leaves build deep organic soil carbon and sustain multi-decade fungal networks.`;
}

/**
 * Generates an ultra-detailed 30m x 30m (900 m²) metered forest micro-plot
 * calibrated to a specific Indiana county, season, and ecological stress parameters.
 */
export function buildMicroPlot(
  county: IndianaCountyRecord,
  params: SimulationParams,
  season: MicroSeason = 'summer-drought'
): MicroPlotDataset {
  const rand = mulberry32(hashSeed(`micro-${county.fips}`));
  const region = getRegionById(county.regionId);
  const mesophication = clamp(params.mesophicationPressure, 0, 100);
  const baseDrought = clamp(params.droughtStress, 0, 1);
  const thinning = clamp(params.thinningIntensity, 0, 40);

  // Seasonal ecological modifiers
  const seasonalDrought =
    season === 'summer-drought'
      ? clamp(baseDrought + 0.18, 0, 1)
      : season === 'spring-flush'
      ? clamp(baseDrought * 0.45, 0, 1)
      : clamp(baseDrought * 0.72, 0, 1);

  const carbonSeasonMult =
    season === 'spring-flush' ? 1.24 : season === 'summer-drought' ? 0.94 : 1.08;
  const waterSeasonMult =
    season === 'summer-drought' ? 1.48 : season === 'spring-flush' ? 0.65 : 0.88;
  const nitrogenSeasonMult =
    season === 'spring-flush' ? 1.32 : season === 'autumn-mast' ? 1.05 : 0.85;

  // Stem density inside 30x30m reflects real county forest density (7 stems in fragmented ag counties up to 14 in heavily forested Knobs)
  const targetStems = clamp(Math.round(7 + (county.canopyCoverPct / 100) * 7), 7, 14);
  const ecmPool = ECM_ORDER[county.regionId];
  const amPool = AM_ORDER[county.regionId];
  const prefix = county.name.slice(0, 3).toUpperCase();

  // Place trees with realistic ecological spacing inside [2.4m .. 27.6m]
  const coords: Array<{ x: number; y: number; stratum: TreeStratum; dbh: number; preferEcm: boolean }> = [];

  // Slot 0: Primary veteran hub near center-west so the micro-plot always has an anchor mother tree
  coords.push({
    x: round1(11.5 + rand() * 4.5),
    y: round1(11.5 + rand() * 5.0),
    stratum: 'Canopy Hub',
    dbh: round1(28 + rand() * 8),
    preferEcm: county.ecmSharePct >= 42,
  });

  // Slot 1: Secondary canopy co-dominant/hub in opposite quadrant
  coords.push({
    x: round1(19.5 + rand() * 5.2),
    y: round1(16.5 + rand() * 6.5),
    stratum: county.canopyCoverPct >= 35 ? 'Canopy Hub' : 'Co-Dominant',
    dbh: round1(23 + rand() * 8),
    preferEcm: rand() * 100 < county.ecmSharePct + 12,
  });

  // Slot 2: Regenerating shaded sapling positioned within 5–8m of the primary hub to demonstrate mother-tree subsidy
  const angle = rand() * Math.PI * 2;
  const distFromHub = 5.0 + rand() * 2.8;
  coords.push({
    x: round1(clamp(coords[0].x + Math.cos(angle) * distFromHub, 3.2, 26.8)),
    y: round1(clamp(coords[0].y + Math.sin(angle) * distFromHub, 3.2, 26.8)),
    stratum: 'Regenerating Sapling',
    dbh: round1(3.8 + rand() * 3.4),
    preferEcm: true,
  });

  let attempts = 0;
  while (coords.length < targetStems && attempts < 240) {
    attempts++;
    const x = round1(2.8 + rand() * 24.4);
    const y = round1(2.8 + rand() * 24.4);
    const tooClose = coords.some((c) => Math.hypot(c.x - x, c.y - y) < 4.4);
    if (tooClose) continue;

    const idx = coords.length;
    const isSapling = idx % 4 === 3;
    const isCoDom = !isSapling && idx % 2 === 1;
    const stratum: TreeStratum = isSapling
      ? 'Regenerating Sapling'
      : isCoDom
      ? 'Co-Dominant'
      : 'Midstory';

    const dbh = isSapling
      ? round1(3.6 + rand() * 4.2)
      : isCoDom
      ? round1(16.5 + rand() * 8.5)
      : round1(10.0 + rand() * 7.5);

    coords.push({
      x,
      y,
      stratum,
      dbh,
      preferEcm: rand() * 100 < county.ecmSharePct,
    });
  }

  // Instantiate detailed individual MicroTree objects
  const trees: MicroTree[] = coords.map((slot, idx) => {
    let useEcm = slot.preferEcm;
    if (mesophication >= 68 && slot.stratum === 'Midstory' && idx % 2 === 0) {
      useEcm = false;
    } else if (mesophication <= 30 && slot.stratum === 'Regenerating Sapling') {
      useEcm = true;
    }

    const pool = useEcm ? ecmPool : amPool;
    const speciesId =
      idx === 0 && useEcm
        ? 'white-oak'
        : idx === 2 && useEcm
        ? 'white-oak'
        : pool[idx % pool.length];
    const species = getSpeciesById(speciesId);

    // Realistic allometric scaling for Central Hardwood trees (USFS Jenkins/Chojnacky curves)
    const growthFactor = species.guild === 'ECM' ? 4.3 : 3.1; // Oaks grow slower & older per inch DBH than Tulip Poplar/Maple
    const ageYears = Math.max(11, Math.round(slot.dbh * growthFactor + (rand() * 14 - 7)));
    const heightFeet = Math.round(clamp(16 + Math.pow(slot.dbh, 0.72) * 7.4, 18, 118));
    const crownRadiusMeters = round1(clamp(1.2 + slot.dbh * 0.165, 1.3, 6.2));
    const rootRadiusMeters = round1(crownRadiusMeters * (species.guild === 'ECM' ? 1.65 : 1.42));
    const rootDepthMeters = round1(
      species.speciesRootDepth ??
        (species.id === 'white-oak'
          ? 2.8
          : species.id === 'shagbark-hickory'
          ? 2.6
          : species.id === 'northern-red-oak'
          ? 2.3
          : species.guild === 'ECM'
          ? 1.9
          : 1.35)
    );
    const leafAreaIndex = round1(
      clamp(
        (slot.stratum === 'Canopy Hub' ? 5.1 : slot.stratum === 'Co-Dominant' ? 4.2 : 2.6) +
          (species.shadeTolerance === 'Tolerant' ? 0.6 : 0) +
          (rand() * 0.5 - 0.25),
        1.6,
        6.8
      )
    );
    // Jenkins dry biomass approximation (lbs)
    const biomassLbs = Math.round(3.8 * Math.pow(slot.dbh, 2.38));
    const annualCarbonKg = round1(
      clamp(
        (slot.dbh * 1.45 + leafAreaIndex * 2.1) *
          (1 - seasonalDrought * (species.guild === 'ECM' ? 0.14 : 0.34)) *
          carbonSeasonMult,
        4.2,
        68
      )
    );

    const baseColonization =
      species.guild === 'ECM'
        ? 82 - mesophication * 0.18 + thinning * 0.15
        : 74 + mesophication * 0.14 - seasonalDrought * 18;
    const rootColonizationPct = Math.round(clamp(baseColonization + (rand() * 8 - 4), 34, 96));

    const hyphalDensityKmPerM2 = round1(
      clamp(
        (species.guild === 'ECM' ? 1.45 : 0.92) * (rootColonizationPct / 80) * (slot.dbh / 18 + 0.45),
        0.35,
        2.9
      )
    );

    const rhizospherePh = round1(
      (species.guild === 'ECM' ? 5.25 : 6.15) + (county.regionId === 'knobs' ? -0.25 : 0.15) + (rand() * 0.3 - 0.15)
    );

    const litterCnRatio =
      species.id === 'white-oak' || species.id === 'northern-red-oak'
        ? 48
        : species.id === 'american-beech'
        ? 52
        : species.id === 'shagbark-hickory'
        ? 41
        : species.id === 'sugar-maple'
        ? 29
        : 24;

    const healthStatus: 'Thriving' | 'Balanced' | 'Stressed' =
      (species.guild === 'AM' && seasonalDrought >= 0.65) ||
      (species.guild === 'ECM' && mesophication >= 76 && slot.stratum === 'Regenerating Sapling')
        ? 'Stressed'
        : rootColonizationPct >= 76 && seasonalDrought <= 0.55
        ? 'Thriving'
        : 'Balanced';

    return {
      id: `m-${county.fips}-${idx + 1}`,
      tag: `${prefix}-${String(idx + 1).padStart(2, '0')}`,
      speciesId: species.id,
      species,
      guild: species.guild,
      stratum: slot.stratum,
      xMeters: slot.x,
      yMeters: slot.y,
      dbhInches: slot.dbh,
      ageYears,
      heightFeet,
      crownRadiusMeters,
      rootRadiusMeters,
      rootDepthMeters,
      leafAreaIndex,
      biomassLbs,
      annualCarbonKg,
      rootColonizationPct,
      hyphalDensityKmPerM2,
      rhizospherePh,
      litterCnRatio,
      fungalMicrobiome: buildFungalBreakdown(species, seasonalDrought, rand),
      isHub: false,
      degree: 0,
      netCarbonGramsWk: 0,
      nitrogenUptakeMg: 0,
      phosphorusUptakeMg: 0,
      waterTransferLitersWk: 0,
      healthStatus,
      plainEnglishRole: '',
    };
  });

  // Build exact meter-scale root-zone & hyphal overlaps
  const links: MicroHyphalLink[] = [];
  const candidates: Array<{ dist: number; src: MicroTree; tgt: MicroTree; link: MicroHyphalLink }> = [];

  for (let i = 0; i < trees.length; i++) {
    for (let j = i + 1; j < trees.length; j++) {
      const a = trees[i];
      const b = trees[j];
      const dist = round1(Math.hypot(a.xMeters - b.xMeters, a.yMeters - b.yMeters));
      const combinedReach = (a.rootRadiusMeters + b.rootRadiusMeters) * 0.92 + 3.2;

      if (a.guild === b.guild && dist <= Math.min(14.5, combinedReach)) {
        const [src, tgt] = a.dbhInches >= b.dbhInches ? [a, b] : [b, a];
        const prox = clamp(1 - dist / 15.5, 0.24, 1);

        if (src.guild === 'ECM') {
          const mesoPenalty = clamp(1 - (mesophication / 100) * 0.36, 0.45, 1);
          const strength = round1(clamp(prox * mesoPenalty, 0.2, 1));
          const toSapling = tgt.stratum === 'Regenerating Sapling';
          const carbonGramsWk = round1((toSapling ? 19.5 : 12.2) * strength * carbonSeasonMult * (1 + thinning * 0.008));
          const nitrogenMgKg = round1(16.4 * strength * nitrogenSeasonMult);
          const phosphorusMgKg = round1(6.8 * strength);
          const waterLitersWk = round1((5.5 + seasonalDrought * 15.0) * strength * waterSeasonMult);
          const fungalTaxon =
            seasonalDrought >= 0.52
              ? 'Cenococcum geophilum'
              : src.fungalMicrobiome[0]?.taxon ?? 'Russula spp.';

          candidates.push({
            dist,
            src,
            tgt,
            link: {
              id: `ml-${src.id}-${tgt.id}`,
              sourceId: src.id,
              targetId: tgt.id,
              guild: 'ECM',
              distanceMeters: dist,
              fungalTaxon,
              soilHorizonDepthCm: Math.round(14 + (dist / 14) * 18),
              strength,
              carbonGramsWk,
              nitrogenMgKg,
              phosphorusMgKg,
              waterLitersWk,
              directionLabel: toSapling
                ? `${src.tag} hub → ${tgt.tag} sapling subsidy`
                : `Bidirectional ECM trade (${src.tag} ↔ ${tgt.tag})`,
              mechanismPlain: toSapling
                ? `${src.species.commonName} (${src.tag}) photosynthesizes in full sun and routes surplus glucose + deep taproot water across ${dist.toFixed(1)} m of ${fungalTaxon} hyphae to help shaded ${tgt.species.commonName} (${tgt.tag}) survive.`
                : `Shared ${fungalTaxon} hyphae bridge ${dist.toFixed(1)} m between ${src.species.commonName} and ${tgt.species.commonName}, mining organic nitrogen from slow-decaying oak/hickory leaf litter.`,
              status: mesophication >= 75 || seasonalDrought >= 0.85 ? 'Stressed' : 'Active',
            },
          });
        } else {
          const droughtPenalty = clamp(1 - seasonalDrought * 0.44, 0.32, 1);
          const strength = round1(clamp(prox * droughtPenalty, 0.2, 1));
          const carbonGramsWk = round1(5.8 * strength * carbonSeasonMult);
          const nitrogenMgKg = round1(24.5 * strength * nitrogenSeasonMult * (0.9 + mesophication * 0.004));
          const phosphorusMgKg = round1(15.2 * strength);
          const waterLitersWk = round1((3.2 + seasonalDrought * 4.5) * strength);
          const fungalTaxon = src.fungalMicrobiome[0]?.taxon ?? 'Rhizophagus irregularis';

          candidates.push({
            dist,
            src,
            tgt,
            link: {
              id: `ml-${src.id}-${tgt.id}`,
              sourceId: src.id,
              targetId: tgt.id,
              guild: 'AM',
              distanceMeters: dist,
              fungalTaxon,
              soilHorizonDepthCm: Math.round(8 + (dist / 14) * 10),
              strength,
              carbonGramsWk,
              nitrogenMgKg,
              phosphorusMgKg,
              waterLitersWk,
              directionLabel: `Fast AM mineral loop (${src.tag} ↔ ${tgt.tag})`,
              mechanismPlain: `Shallow ${fungalTaxon} filaments span ${dist.toFixed(1)} m inside the upper A-horizon, rapidly absorbing inorganic nitrate and phosphate released from fast-decaying ${src.species.commonName} and ${tgt.species.commonName} leaves.`,
              status: seasonalDrought >= 0.62 ? 'Stressed' : 'Active',
            },
          });
        }
      } else if (a.guild !== b.guild) {
        const walnut = a.species.allelopathic ? a : b.species.allelopathic ? b : null;
        const neighbor = walnut === a ? b : a;
        if (walnut && dist <= 9.5 && neighbor.speciesId !== 'white-oak') {
          links.push({
            id: `ml-${walnut.id}-${neighbor.id}-juglone`,
            sourceId: walnut.id,
            targetId: neighbor.id,
            guild: 'Allelopathy',
            distanceMeters: dist,
            fungalTaxon: 'Juglone root exudate',
            soilHorizonDepthCm: 16,
            strength: round1(clamp(1 - dist / 10, 0.25, 0.78)),
            carbonGramsWk: 0,
            nitrogenMgKg: 0,
            phosphorusMgKg: 0,
            waterLitersWk: 0,
            directionLabel: `Chemical inhibition (${walnut.tag} ⊣ ${neighbor.tag})`,
            mechanismPlain: `Black Walnut (${walnut.tag}) releases juglone within ${dist.toFixed(1)} m of its root drip-line, reducing fine-root respiration in neighboring ${neighbor.species.commonName}.`,
            status: 'Inhibitory',
          });
        }
      }
    }
  }

  // Keep top 3–4 nearest symbiotic bridges per tree for crisp biological readability
  candidates.sort((x, y) => x.dist - y.dist);
  const localDeg = new Map<string, number>();
  for (const c of candidates) {
    const srcCap = c.src.stratum === 'Canopy Hub' ? 4 : 3;
    const tgtCap = c.tgt.stratum === 'Canopy Hub' ? 4 : 3;
    const sd = localDeg.get(c.src.id) ?? 0;
    const td = localDeg.get(c.tgt.id) ?? 0;
    if (sd >= srcCap || td >= tgtCap) continue;
    localDeg.set(c.src.id, sd + 1);
    localDeg.set(c.tgt.id, td + 1);
    links.push(c.link);
  }

  // Tally per-tree degree and flux totals
  const byId = new Map(trees.map((t) => [t.id, t]));
  for (const link of links) {
    if (link.guild === 'Allelopathy') continue;
    const src = byId.get(link.sourceId);
    const tgt = byId.get(link.targetId);
    if (!src || !tgt) continue;
    src.degree += 1;
    tgt.degree += 1;
    src.netCarbonGramsWk = round1(src.netCarbonGramsWk + link.carbonGramsWk);
    tgt.netCarbonGramsWk = round1(tgt.netCarbonGramsWk - link.carbonGramsWk * 0.65);
    src.nitrogenUptakeMg = round1(src.nitrogenUptakeMg + link.nitrogenMgKg);
    tgt.nitrogenUptakeMg = round1(tgt.nitrogenUptakeMg + link.nitrogenMgKg * 0.85);
    src.phosphorusUptakeMg = round1(src.phosphorusUptakeMg + link.phosphorusMgKg);
    tgt.phosphorusUptakeMg = round1(tgt.phosphorusUptakeMg + link.phosphorusMgKg * 0.85);
    src.waterTransferLitersWk = round1(src.waterTransferLitersWk + link.waterLitersWk);
    tgt.waterTransferLitersWk = round1(tgt.waterTransferLitersWk + link.waterLitersWk * 0.72);
  }

  for (const tree of trees) {
    tree.isHub = tree.guild === 'ECM' && tree.dbhInches >= 22 && tree.degree >= 2;
    tree.plainEnglishRole = buildPlainEnglishRole(
      tree.species,
      tree.stratum,
      tree.isHub,
      tree.degree
    );
  }

  const soilMeta = SOIL_SERIES_BY_REGION[county.regionId];
  const meanSoilPh = round1(
    trees.reduce((acc, t) => acc + t.rhizospherePh, 0) / Math.max(1, trees.length)
  );
  const organicMatterPct = round1(
    clamp(2.4 + (county.ecmSharePct / 100) * 2.5 - (mesophication / 100) * 0.8, 1.8, 5.4)
  );
  const soilMoisturePct = Math.round(
    clamp(38 - seasonalDrought * 24 + (season === 'spring-flush' ? 8 : 0), 11, 48)
  );

  const horizons: SoilHorizonSummary[] = [
    {
      code: 'O',
      name: 'O-Horizon · Leaf Litter & Duff',
      depthRange: '0 – 6 cm',
      composition:
        mesophication >= 65
          ? 'Thin, rapidly decomposing Maple/Poplar litter layer (low C:N)'
          : 'Thick, leathery Oak & Hickory leaf blanket holding soil carbon (high C:N)',
      fungalActivity: 'Saprotrophic & ECM enzymatic foraging zone',
    },
    {
      code: 'A',
      name: 'A-Horizon · Topsoil & Hyphal Mat',
      depthRange: '6 – 28 cm',
      composition: `Dark silt-loam (${organicMatterPct.toFixed(1)}% organic matter, pH ${meanSoilPh.toFixed(1)})`,
      fungalActivity: 'Peak fine-root tip colonization & 80%+ of tree-to-tree hyphal bridges',
    },
    {
      code: 'B',
      name: 'B-Horizon · Clay-Enriched Subsoil',
      depthRange: '28 – 120 cm',
      composition: `${soilMeta.series} holding mineral phosphorus & capillary water`,
      fungalActivity: 'Deep structural roots & drought-hardy Cenococcum hyphae',
    },
    {
      code: 'C',
      name: 'Deep Taproot & Hydraulic Lift Zone',
      depthRange: '120 – 300 cm',
      composition: 'Weathered bedrock / glacial till moisture reservoir',
      fungalActivity: 'White Oak & Hickory taproots lift groundwater up to A-horizon at night',
    },
  ];

  return {
    countyFips: county.fips,
    countyName: county.name,
    regionId: county.regionId,
    plotLabel: county.landmark
      ? `${county.landmark} · Plot ${prefix}-01`
      : `${county.name} County Reference Stand · Plot ${prefix}-01`,
    plotSizeMeters: PLOT_SIZE_METERS,
    season,
    elevationFeet: soilMeta.elevBase + Math.round((rand() - 0.5) * 110),
    soilSeries: `${soilMeta.series} (${region.shortName} Unit)`,
    meanSoilPh,
    organicMatterPct,
    soilMoisturePct,
    trees,
    links,
    horizons,
  };
}

// Type guard extension for optional root depth overrides
declare module '../data/indianaForestData' {
  interface SpeciesProfile {
    speciesRootDepth?: number;
  }
}
