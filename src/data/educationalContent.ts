export type GlossaryCategory = 'All' | 'Fungi & Networks' | 'Trees & Soil' | 'Forest Management';

export interface WalkthroughStage {
  step: number;
  title: string;
  shortLabel: string;
  plainSummary: string;
  mechanismDetail: string;
  indianaExample: string;
  visualMode: 'photosynthesis' | 'fungal-trade' | 'mother-tree' | 'mesophication';
  keyMetricLabel: string;
  keyMetricValue: string;
}

export interface GuildPrimerProfile {
  id: 'ECM' | 'AM';
  name: string;
  nickname: string;
  indianaTrees: string[];
  howItConnects: string;
  whatItTrades: string;
  soilImpact: string;
  droughtBehavior: string;
  carbonRetentionYears: string;
  litterDecaySpeed: string;
  nitrogenStyle: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  pronunciation?: string;
  category: Exclude<GlossaryCategory, 'All'>;
  plainDefinition: string;
  whyItMattersInIndiana: string;
  tryInAppLabel: string;
  targetAction: 'microplot' | 'atlas' | 'stand' | 'management';
}

export interface ConceptCheckQuestion {
  id: string;
  prompt: string;
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
  explanation: string;
}

export const WALKTHROUGH_STAGES: WalkthroughStage[] = [
  {
    step: 1,
    title: 'Sunlight Becomes Liquid Sugar',
    shortLabel: '1. Sunlight to Sugar',
    plainSummary:
      'Tall canopy trees act like solar panels. Through photosynthesis, an adult White Oak converts sunlight and CO₂ into sugars—and sends up to 20–30% of that sugar straight down to its roots.',
    mechanismDetail:
      'Sugars travel downward through the tree’s phloem tissue (just beneath the bark) into miles of microscopic root tips buried in the top 25 cm of forest soil.',
    indianaExample:
      'A single 30-inch White Oak in Brown County produces enough surplus carbon each summer to feed a dense mat of underground fungal partners across 300+ square meters.',
    visualMode: 'photosynthesis',
    keyMetricLabel: 'Sugar Allocated Belowground',
    keyMetricValue: '20–30% of photosynthesis',
  },
  {
    step: 2,
    title: 'The Underground Trade Market',
    shortLabel: '2. Underground Trade',
    plainSummary:
      'Tree roots are thick and blunt, so they struggle to reach tiny soil pores on their own. Beneficial fungi (mycorrhizae) grow threads 100× thinner than roots and trade soil nutrients & water for the tree’s sugars.',
    mechanismDetail:
      'Fungal threads (hyphae) secrete digestive enzymes that unlock bound nitrogen and phosphorus from fallen oak leaves and clay silt—minerals the tree could not extract alone.',
    indianaExample:
      'In southern Indiana’s acidic sandstone ridges, ectomycorrhizal fungi like Russula and Cenococcum supply the majority of nitrogen used by mature oaks and hickories.',
    visualMode: 'fungal-trade',
    keyMetricLabel: 'Hyphal Reach Multiplier',
    keyMetricValue: 'Up to 100× root surface area',
  },
  {
    step: 3,
    title: 'How Neighboring Trees Share Resources',
    shortLabel: '3. Tree-to-Tree Sharing',
    plainSummary:
      'When two nearby trees of the same fungal family plug into the same fungal network, they form a shared underground bridge. Sunlit "hub" trees can subsidize shaded seedlings with extra sugar and subsoil water.',
    mechanismDetail:
      'During dry August nights, deep White Oak taproots lift moisture from 2–3 meters underground into shallow topsoil ("hydraulic lift"), where shared ECM hyphae route water to neighboring young oaks.',
    indianaExample:
      'In the Hoosier National Forest, oak seedlings connected to mature oak hub networks survive summer drought at significantly higher rates than isolated seedlings.',
    visualMode: 'mother-tree',
    keyMetricLabel: 'Drought Taproot Depth',
    keyMetricValue: '2.5 – 3.0 meters',
  },
  {
    step: 4,
    title: 'Why Mesophication Breaks the Oak Web',
    shortLabel: '4. Mesophication Shift',
    plainSummary:
      'Trees only link directly with neighbors that share their fungal guild. When shade-tolerant Sugar Maples (AM fungi) crowd under mature Oaks (ECM fungi), they cast deep shade and change the soil chemistry.',
    mechanismDetail:
      'Maple leaves decay fast into damp, nitrogen-rich soil that favors AM fungi—starving oak seedlings of both sunlight and compatible ECM fungal bridges.',
    indianaExample:
      'Indiana FIA inventories show oaks still dominate the tall canopy (71.9% oak-hickory group), yet Sugar Maple makes up nearly 40% of young understory saplings—a slow fungal and canopy regime shift.',
    visualMode: 'mesophication',
    keyMetricLabel: 'Knobs Understory Maple Share',
    keyMetricValue: '38% vs. 6% White Oak',
  },
];

export const GUILD_PRIMER_PROFILES: Record<'ECM' | 'AM', GuildPrimerProfile> = {
  ECM: {
    id: 'ECM',
    name: 'Ectomycorrhizal (ECM) Guild',
    nickname: 'The Slow Carbon Vault',
    indianaTrees: ['White Oak', 'Northern Red Oak', 'Shagbark Hickory', 'American Beech'],
    howItConnects:
      'Fungal threads weave a protective sheath (mantle) around the outside of fine root tips and slide between outer root cells (the Hartig net) without piercing cell walls.',
    whatItTrades:
      'Fungi use specialized enzymes to mine organic nitrogen locked inside tough, slow-decaying leaves and trade it—plus deep drought moisture—for tree sugars.',
    soilImpact:
      'Builds thick, spongy leaf litter and locks carbon in topsoil for decades. Keeps nitrogen tightly recycled inside the forest rather than leaching into Indiana streams.',
    droughtBehavior:
      'High drought resilience: dark-walled fungi like Cenococcum geophilum resist soil drying while oak taproots lift groundwater from 2–3 meters deep.',
    carbonRetentionYears: 'Slow · Decades to centuries',
    litterDecaySpeed: '2 – 4 years (high C:N ~48:1)',
    nitrogenStyle: 'Conservative organic N mining',
  },
  AM: {
    id: 'AM',
    name: 'Arbuscular Mycorrhizal (AM) Guild',
    nickname: 'The Fast Mineral Highway',
    indianaTrees: ['Sugar Maple', 'Tulip Poplar', 'American Sycamore', 'Black Walnut'],
    howItConnects:
      'Microscopic fungal filaments enter directly inside root cells and branch into tiny tree-shaped exchange organs called arbuscules.',
    whatItTrades:
      'Excels at absorbing fast-moving inorganic phosphorus and nitrate dissolved in moist, fertile topsoil—fueling rapid height growth and dense shade foliage.',
    soilImpact:
      'Thin, nutrient-rich leaves decompose in a single season. Speeds up nutrient cycling, but lowers long-term soil carbon storage and increases winter nitrate leaching risk.',
    droughtBehavior:
      'More sensitive to mid-summer drought: shallow root mats lose moisture faster on upland Indiana ridges compared to deep-rooted oak-ECM stands.',
    carbonRetentionYears: 'Fast · Months to a few years',
    litterDecaySpeed: '< 1 year (low C:N ~24–29:1)',
    nitrogenStyle: 'Rapid inorganic nitrate uptake',
  },
};

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'mycorrhiza',
    term: 'Mycorrhiza',
    pronunciation: 'my-koh-RY-zuh ("fungus-root")',
    category: 'Fungi & Networks',
    plainDefinition:
      'A mutually beneficial partnership between a tree’s roots and soil fungi. The tree feeds the fungus photosynthetic sugars, and the fungus brings the tree water, nitrogen, and phosphorus.',
    whyItMattersInIndiana:
      'Almost 100% of Indiana’s native forest trees depend on mycorrhizal fungi; without them, upland oak-hickory ridges could not sustain dense timber.',
    tryInAppLabel: 'See fungi in 30×30m Micro-Plot',
    targetAction: 'microplot',
  },
  {
    id: 'hyphae',
    term: 'Hyphae & Hyphal Bridges',
    pronunciation: 'HY-fee',
    category: 'Fungi & Networks',
    plainDefinition:
      'Microscopic, thread-like fungal filaments that spread through soil like fine cotton fibers. When hyphae connect the roots of two compatible trees, they create a living nutrient pipeline.',
    whyItMattersInIndiana:
      'A single square meter of undisturbed Brown County forest topsoil can contain 1 to 2 kilometers of active mycorrhizal hyphae.',
    tryInAppLabel: 'Inspect hyphal bridges',
    targetAction: 'microplot',
  },
  {
    id: 'guild',
    term: 'Fungal Guild (ECM vs. AM)',
    category: 'Fungi & Networks',
    plainDefinition:
      'The "compatibility family" of fungi a tree partners with. Oaks and hickories belong to the ECM guild; maples, poplars, and walnuts belong to the AM guild. Trees primarily share underground links within their own guild.',
    whyItMattersInIndiana:
      'Knowing whether a stand is ECM- or AM-dominated predicts its carbon storage, drought tolerance, and stream water quality under Indiana University’s MANE framework.',
    tryInAppLabel: 'Compare guilds in Stand Lab',
    targetAction: 'stand',
  },
  {
    id: 'hub-tree',
    term: 'Canopy Hub ("Mother Tree")',
    category: 'Fungi & Networks',
    plainDefinition:
      'An older, large-diameter canopy tree whose expansive roots connect to many surrounding trees via shared fungal hyphae, acting as a carbon and water reserve during stress.',
    whyItMattersInIndiana:
      'Preserving large veteran White Oaks (26–36" DBH) during timber harvests keeps the underground ECM fungal bank intact for the next generation of saplings.',
    tryInAppLabel: 'Locate hub trees in Micro-Plot',
    targetAction: 'microplot',
  },
  {
    id: 'hydraulic-lift',
    term: 'Hydraulic Lift',
    category: 'Trees & Soil',
    plainDefinition:
      'At night, when leaves stop transpiring, deep taproots pull moisture up from damp subsoil and release small amounts into dry upper topsoil—hydrating fine roots and shared fungi.',
    whyItMattersInIndiana:
      'Helps Indiana upland oak forests endure late-summer August droughts without losing fine-root fungal networks.',
    tryInAppLabel: 'View root depth cross-section',
    targetAction: 'microplot',
  },
  {
    id: 'mesophication',
    term: 'Mesophication',
    pronunciation: 'mez-oh-fih-KAY-shun',
    category: 'Forest Management',
    plainDefinition:
      'A gradual forest shift where shade-loving, moisture-retaining species (especially Sugar Maple and American Beech) replace sun-loving Oaks and Hickories after decades without low-intensity fire or canopy gaps.',
    whyItMattersInIndiana:
      'It is the #1 long-term ecological change measured across Indiana forests by the USFS FIA and Purdue’s Hardwood Ecosystem Experiment.',
    tryInAppLabel: 'Simulate mesophication impact',
    targetAction: 'stand',
  },
  {
    id: 'dbh',
    term: 'DBH (Diameter at Breast Height)',
    category: 'Trees & Soil',
    plainDefinition:
      'The standard forestry measurement of a tree’s trunk width taken 4.5 feet (1.37 meters) above the ground. Larger DBH strongly correlates with tree age, biomass, and fungal network connectivity.',
    whyItMattersInIndiana:
      'USFS foresters measure DBH across thousands of Indiana FIA plots to estimate statewide timber volume and carbon storage.',
    tryInAppLabel: 'Explore county canopy data',
    targetAction: 'atlas',
  },
  {
    id: 'allelopathy',
    term: 'Allelopathy (Juglone)',
    pronunciation: 'uh-lee-LOP-uh-thee',
    category: 'Trees & Soil',
    plainDefinition:
      'Chemical defense by which a tree releases compounds from its roots and hulls that slow the growth of competing plant species nearby. Black Walnut produces a well-known compound called juglone.',
    whyItMattersInIndiana:
      'Black Walnut is one of Indiana’s highest-value native hardwoods; foresters account for its juglone zones when planting neighboring seedlings.',
    tryInAppLabel: 'Inspect walnut root zones',
    targetAction: 'microplot',
  },
  {
    id: 'shelterwood',
    term: 'Shelterwood Thinning',
    category: 'Forest Management',
    plainDefinition:
      'A careful forest management method that removes crowded shade-casting midstory trees (often young maples) while leaving mature Oak hub trees standing so sunlight reaches the forest floor.',
    whyItMattersInIndiana:
      'Purdue FNR trials in Morgan-Monroe and Yellowwood State Forests show shelterwood + prescribed fire dramatically boosts oak regeneration without severing ECM fungal hubs.',
    tryInAppLabel: 'Compare prescriptions',
    targetAction: 'management',
  },
];

export const CONCEPT_CHECK_QUESTIONS: ConceptCheckQuestion[] = [
  {
    id: 'q1',
    prompt:
      'In a Brown County forest, can a mature White Oak (ECM) and a neighboring Sugar Maple (AM) share nutrients through a direct mycorrhizal bridge?',
    options: [
      { id: 'a', label: 'Yes — all hardwood trees share the same fungal threads' },
      {
        id: 'b',
        label: 'No — they partner with different fungal guilds (ECM vs. AM)',
      },
      { id: 'c', label: 'Only during spring leaf-out' },
    ],
    correctOptionId: 'b',
    explanation:
      'Correct! White Oak partners with Ectomycorrhizal (ECM) fungi, whereas Sugar Maple partners with Arbuscular Mycorrhizal (AM) fungi. Direct tree-to-tree fungal bridges form primarily between compatible trees in the same guild.',
  },
  {
    id: 'q2',
    prompt:
      'Why do Indiana forest ecologists keep veteran White Oaks standing during a shelterwood thinning?',
    options: [
      {
        id: 'a',
        label: 'They act as ECM fungal hubs and acorn sources that subsidize regenerating oak seedlings',
      },
      { id: 'b', label: 'They prevent leaf litter from accumulating on the forest floor' },
      { id: 'c', label: 'They eliminate all arbuscular fungi from Indiana soils' },
    ],
    correctOptionId: 'a',
    explanation:
      'Exactly right. Keeping mature ECM hub trees preserves the underground fungal network and deep hydraulic-lift water supply while selective midstory removal lets sunlight reach oak saplings.',
  },
  {
    id: 'q3',
    prompt:
      'What happens to Indiana soil carbon and nitrogen cycling as a stand shifts from Oak-Hickory (ECM) toward Sugar Maple (AM)?',
    options: [
      { id: 'a', label: 'Leaf litter decays much slower and topsoil becomes drier' },
      {
        id: 'b',
        label: 'Leaf litter decays faster, accelerating nitrate cycling while lowering long-term topsoil carbon storage',
      },
      { id: 'c', label: 'Soil chemistry does not change when tree species shift' },
    ],
    correctOptionId: 'b',
    explanation:
      'Spot on! Under Indiana University’s MANE framework, AM-dominated maple litter breaks down quickly, shifting soil from slow, carbon-rich organic cycling toward fast inorganic nitrate cycling.',
  },
];
