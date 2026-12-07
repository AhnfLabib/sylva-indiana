export type FungalGuild = 'ECM' | 'AM';

export type RegionId = 'knobs' | 'lower-wabash' | 'upland-flats' | 'northern';

export type NutrientLayer = 'all' | 'carbon' | 'nitrogen' | 'phosphorus' | 'water';

export type TreeStratum = 'Canopy Hub' | 'Co-Dominant' | 'Midstory' | 'Regenerating Sapling';

export interface SpeciesProfile {
  id: string;
  commonName: string;
  scientificName: string;
  family: string;
  guild: FungalGuild;
  guildLabel: string;
  isKeystoneHub: boolean;
  fiaVolumePct: number; // % of statewide live sound wood volume (>=5" DBH)
  fiaStemPct: number; // % of statewide live trees (>=1" DBH)
  maxHeightFt: number;
  lifespanYears: string;
  droughtTolerance: 'High' | 'Moderate' | 'Low';
  shadeTolerance: 'Intolerant' | 'Intermediate' | 'Tolerant';
  fungalPartners: string[];
  nutrientRole: string;
  soilImpact: string;
  resilienceContribution: string;
  wildlifeValue: string;
  managementGuidance: string;
  allelopathic?: boolean;
  threatWatch?: string;
  leafMotif: 'lobed-white' | 'lobed-red' | 'tulip' | 'maple' | 'compound-hickory' | 'beech' | 'walnut' | 'sycamore';
}

export interface ForestGroupShare {
  group: string;
  pct: number;
  dominantGuild: FungalGuild | 'Mixed';
}

export interface RegionUnit {
  id: RegionId;
  name: string;
  shortName: string;
  subtitle: string;
  forestAcres: number; // approximate USFS FIA acres
  stateForestSharePct: number;
  canopyCoverPct: number; // mean land area covered by forest canopy
  basalAreaSqFtAcre: number;
  baselineMesophication: number; // 0-100
  baselineDrought: number; // 0-1
  ecmCanopySharePct: number; // % of overstory basal area associated with ECM
  soilType: string;
  keyPreserves: string[];
  ecologicalSummary: string;
  managementPriority: string;
  forestGroups: ForestGroupShare[];
  speciesComposition: Array<{
    speciesId: string;
    canopySharePct: number;
    understorySharePct: number;
  }>;
  mapLabelPos: { x: number; y: number };
}

export interface ManagementPrescription {
  id: string;
  name: string;
  shortName: string;
  agencyReference: string;
  cadence: string;
  summary: string;
  mechanism: string;
  targetConditions: string;
  simulationParams: {
    mesophicationPressure: number; // 0-100
    droughtStress: number; // 0-1
    thinningIntensity: number; // 0-40
  };
  scores: {
    oakRegeneration: number; // 0-100
    ecmConnectivity: number; // 0-100
    soilCarbonStability: number; // 0-100
    nitrateRetention: number; // 0-100
    droughtResilience: number; // 0-100
  };
  expectedOutcome: string;
}

export interface DataSourceCitation {
  id: string;
  title: string;
  institution: string;
  year: string;
  scope: string;
  url: string;
}

export const STATEWIDE_STATS = {
  totalForestAcres: 4_810_000,
  canopyCoverPct: 21.1,
  hardwoodSharePct: 95.4,
  oakHickoryGroupPct: 71.9,
  elmAshCottonwoodPct: 14.1,
  mapleBeechBirchPct: 7.2,
  otherGroupsPct: 6.8,
  surveyUnits: 4,
};

export const INDIANA_SPECIES: SpeciesProfile[] = [
  {
    id: 'white-oak',
    commonName: 'White Oak',
    scientificName: 'Quercus alba',
    family: 'Fagaceae',
    guild: 'ECM',
    guildLabel: 'Ectomycorrhizal (ECM)',
    isKeystoneHub: true,
    fiaVolumePct: 7.6,
    fiaStemPct: 3.1,
    maxHeightFt: 100,
    lifespanYears: '250–400 yrs',
    droughtTolerance: 'High',
    shadeTolerance: 'Intermediate',
    fungalPartners: ['Russula spp.', 'Cenococcum geophilum', 'Cortinarius spp.', 'Lactarius spp.'],
    nutrientRole:
      'Primary belowground carbon donor; allocates up to 3x more root exudate carbon to ECM sheaths than AM neighbors, scavenging tightly bound organic nitrogen and phosphorus.',
    soilImpact:
      'Slow-decomposing, tannin-rich leaf litter builds recalcitrant soil organic matter and maintains acidic, fungi-dominated soils with minimal nitrate leaching.',
    resilienceContribution:
      'Acts as a multi-century hub node in Indiana oak-hickory forests. Deep taproots perform hydraulic lift during summer droughts, redistributing subsoil moisture through shared ECM hyphae to shaded seedlings and neighboring oaks.',
    wildlifeValue:
      'Sweet acorns provide critical autumn mast for over 90 native vertebrate species, while fissured bark supports overwintering arthropods and woodland songbirds.',
    managementGuidance:
      'Requires 20–35% canopy light openings and periodic low-intensity surface fire to prevent shade-tolerant Sugar Maple from severing oak seedling recruitment.',
    threatWatch: 'Severe recruitment bottleneck across Indiana due to fire suppression and mesophication.',
    leafMotif: 'lobed-white',
  },
  {
    id: 'northern-red-oak',
    commonName: 'Northern Red Oak',
    scientificName: 'Quercus rubra',
    family: 'Fagaceae',
    guild: 'ECM',
    guildLabel: 'Ectomycorrhizal (ECM)',
    isKeystoneHub: true,
    fiaVolumePct: 6.4,
    fiaStemPct: 2.4,
    maxHeightFt: 95,
    lifespanYears: '200–300 yrs',
    droughtTolerance: 'High',
    shadeTolerance: 'Intermediate',
    fungalPartners: ['Amanita rubescens', 'Laccaria laccata', 'Scleroderma citrinum', 'Russula emetica'],
    nutrientRole:
      'High-throughput ECM partner bridging mid-slope and ridge stands; shares photosynthetic carbon and jasmonate defense signals across interspecific oak-hickory hyphal bridges.',
    soilImpact:
      'Sustains elevated fungal-to-bacterial biomass ratios and extracellular phenol-oxidase enzymes that lock nitrogen in organic humus.',
    resilienceContribution:
      'Faster growth rate than White Oak allows rapid canopy recovery after windthrow or moderate harvest while retaining the slow-cycling ECM biogeochemical economy.',
    wildlifeValue:
      'Produces high-lipid acorns that persist through late winter when White Oak mast is exhausted, sustaining wild turkey, deer, and blue jays.',
    managementGuidance:
      'Responds strongly to two-stage shelterwood harvests paired with understory maple control; monitor for Oak Wilt (Bretziella fagacearum) root-graft transmission.',
    threatWatch: 'Susceptible to Oak Wilt transmission across fused intraspecific root grafts.',
    leafMotif: 'lobed-red',
  },
  {
    id: 'tulip-poplar',
    commonName: 'Tulip Poplar',
    scientificName: 'Liriodendron tulipifera',
    family: 'Magnoliaceae',
    guild: 'AM',
    guildLabel: 'Arbuscular Mycorrhizal (AM)',
    isKeystoneHub: false,
    fiaVolumePct: 12.5,
    fiaStemPct: 4.8,
    maxHeightFt: 130,
    lifespanYears: '150–250 yrs',
    droughtTolerance: 'Low',
    shadeTolerance: 'Intolerant',
    fungalPartners: ['Rhizophagus irregularis', 'Funneliformis mosseae', 'Glomus spp.'],
    nutrientRole:
      'Rapidly assimilates inorganic nitrate and dissolved orthophosphate via intracellular AM arbuscules, driving fast foliar turnover and high aboveground wood volume.',
    soilImpact:
      'Nutrient-rich, low-lignin leaf litter decomposes within a single season, stimulating bacterial mineralization and rapid inorganic nitrogen cycling.',
    resilienceContribution:
      'Indiana’s state tree and #1 species by timber volume (12.5%). Rapidly colonizes large storm gaps and cove sites, sequestering high early-successional biomass and anchoring upper canopy structure.',
    wildlifeValue:
      'Large cup-shaped May blossoms yield abundant early-season nectar for native bees, ruby-throated hummingbirds, and Eastern tiger swallowtail butterflies.',
    managementGuidance:
      'Thrives in moist coves and large openings; avoid excessive single-tree gaps on dry oak ridges where Tulip Poplar outcompetes oak seedlings early but suffers during severe droughts.',
    leafMotif: 'tulip',
  },
  {
    id: 'sugar-maple',
    commonName: 'Sugar Maple',
    scientificName: 'Acer saccharum',
    family: 'Sapindaceae',
    guild: 'AM',
    guildLabel: 'Arbuscular Mycorrhizal (AM)',
    isKeystoneHub: false,
    fiaVolumePct: 11.1,
    fiaStemPct: 16.5,
    maxHeightFt: 90,
    lifespanYears: '200–300 yrs',
    droughtTolerance: 'Low',
    shadeTolerance: 'Tolerant',
    fungalPartners: ['Glomus intraradices', 'Claroideoglomus etunicatum', 'Acaulospora spp.'],
    nutrientRole:
      'Dominates Indiana’s AM inorganic nutrient economy; accelerates soil nitrification (NH4+ to NO3-) and rapid phosphorus cycling across mesic benches and understories.',
    soilImpact:
      'Produces moist, flat-lying litter beds that retain surface dampness, suppress ground fire, raise soil pH, and shift microbial communities from ECM fungi to bacteria.',
    resilienceContribution:
      'Provides exceptional deep-shade canopy closure, microclimate cooling, and watershed temperature buffering, but unchecked expansion drives mesophication—displacing drought-adapted ECM oaks.',
    wildlifeValue:
      'Early spring flowers nourish emerging pollinators, winged samaras feed rodents and songbirds, and cavities shelter flying squirrels.',
    managementGuidance:
      'Maintain in mesic north-facing ravines and beech-maple coves while selectively thinning in upland oak stands to preserve regional ECM/AM guild diversity.',
    threatWatch: 'Primary driver of upland mesophication; vulnerable to prolonged summer vapor pressure deficit.',
    leafMotif: 'maple',
  },
  {
    id: 'shagbark-hickory',
    commonName: 'Shagbark Hickory',
    scientificName: 'Carya ovata',
    family: 'Juglandaceae',
    guild: 'ECM',
    guildLabel: 'Ectomycorrhizal (ECM)',
    isKeystoneHub: true,
    fiaVolumePct: 6.1,
    fiaStemPct: 3.8,
    maxHeightFt: 85,
    lifespanYears: '200–350 yrs',
    droughtTolerance: 'High',
    shadeTolerance: 'Intermediate',
    fungalPartners: ['Cenococcum geophilum', 'Russula brevipes', 'Tuber spp.', 'Boletus spp.'],
    nutrientRole:
      'Co-operates directly within the Oak-Hickory ECM network; shares drought-tolerant Cenococcum melanin-rich hyphae that resist desiccation in dry claypan and ridge soils.',
    soilImpact:
      'Deep root architecture mines subsoil calcium and magnesium while sustaining organic-N retention alongside oaks.',
    resilienceContribution:
      'High wood density and deep taproots confer exceptional windthrow and drought resilience, anchoring Indiana’s upland flatwoods and southern knobs against climate extremes.',
    wildlifeValue:
      'Distinctive exfoliating bark plates provide primary summer maternity roost habitat for the federally endangered Indiana Bat (Myotis sodalis).',
    managementGuidance:
      'Retain mature Shagbark Hickories during timber harvests as permanent biological legacies and endangered bat roost trees.',
    leafMotif: 'compound-hickory',
  },
  {
    id: 'american-beech',
    commonName: 'American Beech',
    scientificName: 'Fagus grandifolia',
    family: 'Fagaceae',
    guild: 'ECM',
    guildLabel: 'Ectomycorrhizal (ECM)',
    isKeystoneHub: false,
    fiaVolumePct: 5.2,
    fiaStemPct: 7.7,
    maxHeightFt: 85,
    lifespanYears: '250–350 yrs',
    droughtTolerance: 'Low',
    shadeTolerance: 'Tolerant',
    fungalPartners: ['Lactarius subdulcis', 'Russula fellea', 'Xerocomellus chrysenteron'],
    nutrientRole:
      'Unique shade-tolerant ECM specialist; preserves ectomycorrhizal fungal inoculum beneath closed canopies even when light-demanding oaks decline.',
    soilImpact:
      'Thick, slow-decaying marcescent leaf litter insulates soil moisture and sustains saprotrophic and ectomycorrhizal basidiomycete diversity.',
    resilienceContribution:
      'Bridges ecological guilds by maintaining an ECM belowground signature inside late-successional mesic forests (#2 statewide by stem count at 7.7%).',
    wildlifeValue:
      'Triangular beechnuts are among the highest-fat native woodland foods; mature hollow trunks create enduring den trees.',
    managementGuidance:
      'Monitor closely for Beech Leaf Disease (Litylenchus crenatae) and Beech Bark Disease; retain resistant genotypes in northern and central Indiana preserves.',
    threatWatch: 'High regional watchpoint for Beech Leaf Disease (BLD) spread across the Midwest.',
    leafMotif: 'beech',
  },
  {
    id: 'black-walnut',
    commonName: 'Black Walnut',
    scientificName: 'Juglans nigra',
    family: 'Juglandaceae',
    guild: 'AM',
    guildLabel: 'Arbuscular Mycorrhizal (AM)',
    isKeystoneHub: false,
    fiaVolumePct: 4.3,
    fiaStemPct: 2.9,
    maxHeightFt: 100,
    lifespanYears: '150–250 yrs',
    droughtTolerance: 'Moderate',
    shadeTolerance: 'Intolerant',
    fungalPartners: ['Rhizophagus fasciculatus', 'Funneliformis caledonius', 'Glomus aggregatum'],
    nutrientRole:
      'High-demand AM tree thriving in deep, fertile alluvial silt loams; exudes juglone (5-hydroxy-1,4-naphthoquinone) from roots, selectively filtering neighboring plant and microbial networks.',
    soilImpact:
      'Promotes rapid nitrogen mineralization in bottomland corridors while chemically inhibiting competing understory species sensitive to juglone.',
    resilienceContribution:
      'Stabilizes fertile Indiana riparian terraces and agricultural windbreaks while locking dense, decay-resistant carbon in dark heartwood.',
    wildlifeValue:
      'Nutrient-dense walnuts fuel eastern gray and fox squirrels; serves as host plant for the luna moth and walnut sphinx.',
    managementGuidance:
      'Plant in mixed riparian buffers with juglone-tolerant AM/ECM companions (tulip poplar, sycamore, white oak); watch for Thousand Cankers Disease.',
    allelopathic: true,
    leafMotif: 'walnut',
  },
  {
    id: 'american-sycamore',
    commonName: 'American Sycamore',
    scientificName: 'Platanus occidentalis',
    family: 'Platanaceae',
    guild: 'AM',
    guildLabel: 'Arbuscular Mycorrhizal (AM)',
    isKeystoneHub: false,
    fiaVolumePct: 3.9,
    fiaStemPct: 1.8,
    maxHeightFt: 120,
    lifespanYears: '250–400 yrs',
    droughtTolerance: 'Low',
    shadeTolerance: 'Intermediate',
    fungalPartners: ['Glomus mosseae', 'Rhizophagus clarus', 'Gigaspora margarita'],
    nutrientRole:
      'Flood-adapted AM symbiont specializing in intercepting agricultural runoff nitrate and dissolved phosphorus along Indiana river corridors.',
    soilImpact:
      'Extensive fibrous root mats trap alluvial sediment during spring floods, preventing streambank collapse and filtering watershed nutrient loads.',
    resilienceContribution:
      'Cornerstone of Indiana’s Elm/Ash/Cottonwood bottomland matrix along the Wabash, White, and Tippecanoe rivers; buffers peak flood energy and cools stream channels.',
    wildlifeValue:
      'Massive hollow trunks provide nesting cavities for barred owls, wood ducks, and chimney swifts; seed balls feed winter finches.',
    managementGuidance:
      'Prioritize in Northern and Lower Wabash riparian buffer restorations to offset agricultural tile-drainage nitrate export.',
    leafMotif: 'sycamore',
  },
];

export const INDIANA_REGIONS: RegionUnit[] = [
  {
    id: 'knobs',
    name: 'Knobs Unit',
    shortName: 'Knobs',
    subtitle: 'Unglaciated Southern Hills · Hoosier National Forest & Morgan-Monroe',
    forestAcres: 1_804_000,
    stateForestSharePct: 45.6,
    canopyCoverPct: 58.4,
    basalAreaSqFtAcre: 112,
    baselineMesophication: 56,
    baselineDrought: 0.35,
    ecmCanopySharePct: 68,
    soilType: 'Well-drained siltstone & sandstone ridge loams (low pH 4.8–5.6)',
    keyPreserves: ['Hoosier National Forest', 'Morgan-Monroe State Forest', 'Brown County State Park', 'Yellowwood State Forest'],
    ecologicalSummary:
      'Indiana’s largest and densest contiguous hardwood matrix, holding nearly half of the state’s timberland. Mature oak-hickory ridges sustain deep ECM hyphal networks, while shaded mid-stories are rapidly infilling with AM Sugar Maple.',
    managementPriority:
      'Reintroduce periodic prescribed fire and two-stage shelterwood thinning on south- and west-facing ridges to sustain ECM White Oak hub regeneration.',
    forestGroups: [
      { group: 'Oak / Hickory', pct: 76.2, dominantGuild: 'ECM' },
      { group: 'Maple / Beech / Birch', pct: 9.8, dominantGuild: 'Mixed' },
      { group: 'Elm / Ash / Cottonwood', pct: 8.4, dominantGuild: 'AM' },
      { group: 'Other Hardwoods & Pine', pct: 5.6, dominantGuild: 'Mixed' },
    ],
    speciesComposition: [
      { speciesId: 'white-oak', canopySharePct: 22, understorySharePct: 6 },
      { speciesId: 'northern-red-oak', canopySharePct: 16, understorySharePct: 5 },
      { speciesId: 'tulip-poplar', canopySharePct: 19, understorySharePct: 9 },
      { speciesId: 'sugar-maple', canopySharePct: 14, understorySharePct: 38 },
      { speciesId: 'shagbark-hickory', canopySharePct: 13, understorySharePct: 8 },
      { speciesId: 'american-beech', canopySharePct: 9, understorySharePct: 22 },
      { speciesId: 'black-walnut', canopySharePct: 4, understorySharePct: 6 },
      { speciesId: 'american-sycamore', canopySharePct: 3, understorySharePct: 6 },
    ],
    mapLabelPos: { x: 180, y: 318 },
  },
  {
    id: 'lower-wabash',
    name: 'Lower Wabash Unit',
    shortName: 'Lower Wabash',
    subtitle: 'Southwestern River Valleys & Transition Hills',
    forestAcres: 929_000,
    stateForestSharePct: 20.5,
    canopyCoverPct: 29.8,
    basalAreaSqFtAcre: 98,
    baselineMesophication: 48,
    baselineDrought: 0.42,
    ecmCanopySharePct: 54,
    soilType: 'Deep alluvial bottomland silt loams & loess-capped uplands',
    keyPreserves: ['Martin State Forest', 'Patoka River National Wildlife Refuge', 'Harmonie State Park'],
    ecologicalSummary:
      'Bridges upland oak-hickory escarpments with broad, flood-pulsed Wabash and White River bottomlands. High AM activity in fertile alluvial corridors intercepts agricultural nitrate alongside upland ECM oak hubs.',
    managementPriority:
      'Reconnect fragmented bottomland AM riparian buffers (sycamore, black walnut) while preserving upland oak-hickory corridors across Martin and Pike counties.',
    forestGroups: [
      { group: 'Oak / Hickory', pct: 69.5, dominantGuild: 'ECM' },
      { group: 'Elm / Ash / Cottonwood', pct: 18.6, dominantGuild: 'AM' },
      { group: 'Maple / Beech / Birch', pct: 6.1, dominantGuild: 'Mixed' },
      { group: 'Other Hardwoods & Pine', pct: 5.8, dominantGuild: 'Mixed' },
    ],
    speciesComposition: [
      { speciesId: 'white-oak', canopySharePct: 16, understorySharePct: 5 },
      { speciesId: 'northern-red-oak', canopySharePct: 12, understorySharePct: 5 },
      { speciesId: 'tulip-poplar', canopySharePct: 17, understorySharePct: 11 },
      { speciesId: 'sugar-maple', canopySharePct: 11, understorySharePct: 26 },
      { speciesId: 'shagbark-hickory', canopySharePct: 12, understorySharePct: 9 },
      { speciesId: 'american-beech', canopySharePct: 7, understorySharePct: 15 },
      { speciesId: 'black-walnut', canopySharePct: 12, understorySharePct: 14 },
      { speciesId: 'american-sycamore', canopySharePct: 13, understorySharePct: 15 },
    ],
    mapLabelPos: { x: 105, y: 312 },
  },
  {
    id: 'upland-flats',
    name: 'Upland Flats Unit',
    shortName: 'Upland Flats',
    subtitle: 'Southeastern Illinoian Till Plain & Southern Flatwoods',
    forestAcres: 643_000,
    stateForestSharePct: 9.2,
    canopyCoverPct: 27.6,
    basalAreaSqFtAcre: 94,
    baselineMesophication: 62,
    baselineDrought: 0.48,
    ecmCanopySharePct: 59,
    soilType: 'Poorly drained Illinoian glacial till with seasonal claypan perched water tables',
    keyPreserves: ['Big Oaks National Wildlife Refuge', 'Muscatatuck National Wildlife Refuge', 'Versailles State Park'],
    ecologicalSummary:
      'Distinctive flatwoods ecosystem experiencing seasonal spring inundation followed by late-summer claypan drought. Cenococcum-rich ECM hickory and white oak guilds are critical for surviving this hydrologic whiplash.',
    managementPriority:
      'Protect remaining vernal flatwoods hydrology and maintain prescribed fire intervals modeled on Big Oaks NWR to sustain oak-hickory flatwoods.',
    forestGroups: [
      { group: 'Oak / Hickory', pct: 68.4, dominantGuild: 'ECM' },
      { group: 'Elm / Ash / Cottonwood', pct: 16.2, dominantGuild: 'AM' },
      { group: 'Maple / Beech / Birch', pct: 9.4, dominantGuild: 'Mixed' },
      { group: 'Other Hardwoods & Pine', pct: 6.0, dominantGuild: 'Mixed' },
    ],
    speciesComposition: [
      { speciesId: 'white-oak', canopySharePct: 18, understorySharePct: 6 },
      { speciesId: 'northern-red-oak', canopySharePct: 11, understorySharePct: 4 },
      { speciesId: 'tulip-poplar', canopySharePct: 16, understorySharePct: 10 },
      { speciesId: 'sugar-maple', canopySharePct: 15, understorySharePct: 34 },
      { speciesId: 'shagbark-hickory', canopySharePct: 16, understorySharePct: 11 },
      { speciesId: 'american-beech', canopySharePct: 12, understorySharePct: 21 },
      { speciesId: 'black-walnut', canopySharePct: 6, understorySharePct: 7 },
      { speciesId: 'american-sycamore', canopySharePct: 6, understorySharePct: 7 },
    ],
    mapLabelPos: { x: 248, y: 294 },
  },
  {
    id: 'northern',
    name: 'Northern Unit',
    shortName: 'Northern',
    subtitle: 'Central Till Plain, Morainal Lakes & Riparian Corridors',
    forestAcres: 1_344_000,
    stateForestSharePct: 24.7,
    canopyCoverPct: 12.8,
    basalAreaSqFtAcre: 82,
    baselineMesophication: 72,
    baselineDrought: 0.30,
    ecmCanopySharePct: 44,
    soilType: 'Deep Wisconsinan glacial till, calcareous outwash, and agricultural loam',
    keyPreserves: ['Indiana Dunes National Park', 'Shades & Turkey Run State Parks', 'Purdue Martell Forest'],
    ecologicalSummary:
      'Spans the heavily agricultural central and northern belt where forest canopy survives as fragmented woodlots, canyon preserves, and river ribbons. Fragmentation limits ECM spore dispersal and elevates edge-driven AM maple dominance.',
    managementPriority:
      'Bridge isolated woodlots with native oak-hickory and riparian sycamore/walnut corridors to restore mycorrhizal dispersal and filter watershed nitrogen.',
    forestGroups: [
      { group: 'Oak / Hickory', pct: 64.1, dominantGuild: 'ECM' },
      { group: 'Elm / Ash / Cottonwood', pct: 20.8, dominantGuild: 'AM' },
      { group: 'Maple / Beech / Birch', pct: 8.9, dominantGuild: 'Mixed' },
      { group: 'Other Hardwoods & Pine', pct: 6.2, dominantGuild: 'Mixed' },
    ],
    speciesComposition: [
      { speciesId: 'white-oak', canopySharePct: 13, understorySharePct: 3 },
      { speciesId: 'northern-red-oak', canopySharePct: 12, understorySharePct: 4 },
      { speciesId: 'tulip-poplar', canopySharePct: 11, understorySharePct: 7 },
      { speciesId: 'sugar-maple', canopySharePct: 21, understorySharePct: 42 },
      { speciesId: 'shagbark-hickory', canopySharePct: 10, understorySharePct: 6 },
      { speciesId: 'american-beech', canopySharePct: 9, understorySharePct: 14 },
      { speciesId: 'black-walnut', canopySharePct: 12, understorySharePct: 11 },
      { speciesId: 'american-sycamore', canopySharePct: 12, understorySharePct: 13 },
    ],
    mapLabelPos: { x: 174, y: 138 },
  },
];

export const MANAGEMENT_PRESCRIPTIONS: ManagementPrescription[] = [
  {
    id: 'fire-suppression',
    name: 'Continued Fire Suppression (Baseline)',
    shortName: 'No Intervention',
    agencyReference: 'Observed USFS FIA Statewide Trend (1998–2024)',
    cadence: 'Passive management',
    summary:
      'Closed canopies with zero surface disturbance allow shade-tolerant Sugar Maple and American Beech to monopolize understory stem counts while oak seedlings die from low light.',
    mechanism:
      'As AM maples replace senescing ECM oaks, litter decomposition accelerates, soil nitrification spikes, and fungal-to-bacterial ratios decline (IU Phillips Lab MANE model).',
    targetConditions: 'Default trajectory across unmanaged private Indiana woodlots (~84% of state forestland).',
    simulationParams: {
      mesophicationPressure: 82,
      droughtStress: 0.45,
      thinningIntensity: 0,
    },
    scores: {
      oakRegeneration: 18,
      ecmConnectivity: 42,
      soilCarbonStability: 48,
      nitrateRetention: 36,
      droughtResilience: 44,
    },
    expectedOutcome:
      'Projected 35–50% decline in upland oak canopy basal area over the next 60 years with increased nitrate leaching into southern Indiana headwaters.',
  },
  {
    id: 'prescribed-fire',
    name: 'Prescribed Low-Intensity Surface Fire',
    shortName: 'Prescribed Fire',
    agencyReference: 'USFS Hoosier National Forest & Purdue HEE Protocol',
    cadence: 'Dormant-season burn every 5–8 years',
    summary:
      'Low-intensity dormant-season burns remove thin-barked maple saplings and damp mesic leaf mats while sparing thick-barked mature oaks and resprouting oak rootstocks.',
    mechanism:
      'Restores light to the forest floor without destroying deep ECM hyphal networks in mineral soil; strengthens White Oak and Shagbark Hickory carbon subsidies to oak regeneration.',
    targetConditions: 'Dry-mesic south- and west-facing ridges in the Knobs and Upland Flats units.',
    simulationParams: {
      mesophicationPressure: 22,
      droughtStress: 0.35,
      thinningIntensity: 12,
    },
    scores: {
      oakRegeneration: 84,
      ecmConnectivity: 89,
      soilCarbonStability: 86,
      nitrateRetention: 88,
      droughtResilience: 85,
    },
    expectedOutcome:
      'Triples competitive oak-hickory sapling density within 10 years while maintaining tight organic nitrogen retention and high ECM fungal diversity.',
  },
  {
    id: 'shelterwood-hub',
    name: 'Shelterwood Thinning + Hub Tree Retention',
    shortName: 'Shelterwood + Hubs',
    agencyReference: 'Purdue FNR Hardwood Ecosystem Experiment (HEE)',
    cadence: '2-stage midstory removal over 10–15 years',
    summary:
      'Selectively removes shade-tolerant midstory stems (20–30% basal area) while permanently retaining veteran White Oak and Shagbark Hickory "mother" hub trees.',
    mechanism:
      'Preserving high-centrality ECM hub trees keeps common mycorrhizal networks intact so regenerating oak saplings plug immediately into existing Russula and Cenococcum hyphae.',
    targetConditions: 'Mature even-aged oak stands with dense maple midstory across Knobs and Lower Wabash.',
    simulationParams: {
      mesophicationPressure: 28,
      droughtStress: 0.30,
      thinningIntensity: 28,
    },
    scores: {
      oakRegeneration: 92,
      ecmConnectivity: 91,
      soilCarbonStability: 82,
      nitrateRetention: 81,
      droughtResilience: 89,
    },
    expectedOutcome:
      'Highest verified oak seedling survival rate while preserving endangered Indiana Bat roost trees and minimizing soil compaction.',
  },
  {
    id: 'riparian-mixed-guild',
    name: 'Mixed-Guild Riparian Corridor Restoration',
    shortName: 'Riparian Corridors',
    agencyReference: 'Indiana DNR Division of Forestry & NRCS Buffer Guidelines',
    cadence: 'Multi-species corridor planting & invasive control',
    summary:
      'Pairs fast-nutrient-intercepting AM floodplain species (Sycamore, Black Walnut) along stream edges with ECM oak-hickory terraces immediately upslope.',
    mechanism:
      'Creates a functional dual-guild watershed filter: AM root webs capture tile-drainage nitrate/phosphorus while upslope ECM stands build durable soil carbon and connect isolated woodlots.',
    targetConditions: 'Fragmented agricultural watersheds in the Northern and Lower Wabash units.',
    simulationParams: {
      mesophicationPressure: 44,
      droughtStress: 0.25,
      thinningIntensity: 10,
    },
    scores: {
      oakRegeneration: 68,
      ecmConnectivity: 74,
      soilCarbonStability: 79,
      nitrateRetention: 93,
      droughtResilience: 78,
    },
    expectedOutcome:
      'Reduces stream-edge nitrate export by up to 40–60% while establishing fungal and wildlife dispersal corridors across Indiana’s northern till plain.',
  },
];

export const DATA_SOURCES: DataSourceCitation[] = [
  {
    id: 'usfs-fia-in',
    title: 'Forests of Indiana: Forest Inventory and Analysis (FIA) Annual Resource Update',
    institution: 'USDA Forest Service, Northern Research Station',
    year: '2023–2024',
    scope: 'Statewide canopy cover (~21%, 4.8M acres), four regional survey units (Knobs, Northern, Lower Wabash, Upland Flats), forest-type groups, live sound wood volume, and stem counts.',
    url: 'https://research.fs.usda.gov/nrs/programs/fia',
  },
  {
    id: 'iu-phillips-mane',
    title: 'The Mycorrhizal-Associated Nutrient Economy (MANE) Framework',
    institution: 'Dr. Richard Phillips Lab, Indiana University Bloomington (Morgan-Monroe State Forest & Lilly-Dickey Woods)',
    year: '2013–2024',
    scope: 'Empirical biogeochemical differences between ECM (oak, hickory, beech) and AM (maple, tulip poplar) stands: belowground carbon allocation, nitrification rates, and soil organic matter retention.',
    url: 'https://phillipslab.bio.indiana.edu/',
  },
  {
    id: 'purdue-hee',
    title: 'Hardwood Ecosystem Experiment (HEE) & Central Hardwood Silviculture',
    institution: 'Purdue University Department of Forestry and Natural Resources & Indiana DNR',
    year: '2006–2024',
    scope: 'Long-term field evaluation of shelterwood harvests, prescribed fire, oak regeneration bottlenecks, and Indiana Bat (Myotis sodalis) roost habitat in Morgan-Monroe and Yellowwood State Forests.',
    url: 'https://heeforeststudy.org/',
  },
  {
    id: 'indiana-dnr-forestry',
    title: 'Indiana Forest Action Plan & Invasive / Disease Surveillance',
    institution: 'Indiana Department of Natural Resources, Division of Forestry',
    year: '2020–2025',
    scope: 'Mesophication dynamics, Beech Leaf Disease monitoring, Oak Wilt management, and watershed riparian buffer recommendations across Indiana.',
    url: 'https://www.in.gov/dnr/forestry/',
  },
];

export function getSpeciesById(id: string): SpeciesProfile {
  return INDIANA_SPECIES.find((s) => s.id === id) ?? INDIANA_SPECIES[0];
}

export function getRegionById(id: RegionId): RegionUnit {
  return INDIANA_REGIONS.find((r) => r.id === id) ?? INDIANA_REGIONS[0];
}
