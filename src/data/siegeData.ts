export type KingdomId =
  | "green_valley"
  | "dark_forest"
  | "desert_kingdom"
  | "frozen_kingdom"
  | "volcanic_kingdom"
  | "royal_kingdom";

export type MaterialId =
  | "wood"
  | "stone"
  | "red_brick"
  | "metal"
  | "ice"
  | "glass"
  | "crystal";

export type LauncherId = "catapult" | "trebuchet" | "slingshot";

export type ProjectileId =
  | "stone_ball"
  | "iron_ball"
  | "fireball"
  | "ice_ball"
  | "arcane_orb"
  | "lightning_orb";

export interface ParallaxLayerSpec {
  id: string;
  label: string;
  scrollFactor: number;
  resolution: string;
  description: string;
}

export interface KingdomEnvironment {
  id: KingdomId;
  name: string;
  subtitle: string;
  imageUrl: string;
  atmosphere: string;
  lightingDirection: string;
  skyHex: string;
  fogHex: string;
  fogDensity: number;
  keyLightHex: string;
  hemiSkyHex: string;
  hemiGroundHex: string;
  groundHex: string;
  groundTrimHex: string;
  particleHex: string;
  particleLabel: string;
  windFactor: number;
  palette: string[];
  parallaxLayers: ParallaxLayerSpec[];
}

export const KINGDOM_ENVIRONMENTS: KingdomEnvironment[] = [
  {
    id: "green_valley",
    name: "Green Valley",
    subtitle: "Emerald Highlands & Alpine Spires",
    imageUrl: "/src/assets/images/env_green_valley_1796562301162.jpg",
    atmosphere: "Crisp golden-hour morning air with valley mist and volumetric sunbeams.",
    lightingDirection: "Upper-right 38° warm key sun · Cool alpine sky fill",
    skyHex: "#7A94A3",
    fogHex: "#C5CEB8",
    fogDensity: 0.011,
    keyLightHex: "#FFF1CF",
    hemiSkyHex: "#A4C9E8",
    hemiGroundHex: "#4A5A37",
    groundHex: "#4F6435",
    groundTrimHex: "#6B573C",
    particleHex: "#F4E5A4",
    particleLabel: "Sunlit pollen & meadow seeds",
    windFactor: 0.15,
    palette: ["#C5CEB8", "#6B8B51", "#3D552E", "#8A6D49", "#E9D18C"],
    parallaxLayers: [
      { id: "sky", label: "Sky Dome", scrollFactor: 0.05, resolution: "3840 × 2160", description: "Golden dawn zenith gradient with layered cumulus clouds." },
      { id: "mountains", label: "Distant Mountains", scrollFactor: 0.18, resolution: "3840 × 1280", description: "Snow-dusted alpine peaks veiled in atmospheric haze." },
      { id: "midground", label: "Middle Landscape", scrollFactor: 0.42, resolution: "3840 × 1080", description: "Rolling emerald hills, meandering river, and pine ridges." },
      { id: "vegetation", label: "Foreground Vegetation", scrollFactor: 0.78, resolution: "2560 × 720", description: "Silhouetted oak boughs, meadow ferns, and stone boulders." },
      { id: "ground", label: "Ground Platform (Bottom 20%)", scrollFactor: 1.0, resolution: "3840 × 440", description: "Flat horizontal grassy siege terrace with compacted earth edge." },
      { id: "particles", label: "Environmental Particles", scrollFactor: 1.12, resolution: "Procedural Sprite", description: "Drifting dandelion tufts, pollen motes, and drifting mist wisps." },
    ],
  },
  {
    id: "dark_forest",
    name: "Dark Forest",
    subtitle: "Moonlit Timberlands & Ancient Arches",
    imageUrl: "/src/assets/images/env_dark_forest_1796562304227.jpg",
    atmosphere: "Cold nocturnal fog illuminated by pale silver moonlight through storm clouds.",
    lightingDirection: "Upper-center-right 52° silver-blue moonlight · Deep indigo bounce",
    skyHex: "#16212E",
    fogHex: "#1D2A38",
    fogDensity: 0.018,
    keyLightHex: "#B5D5F2",
    hemiSkyHex: "#466382",
    hemiGroundHex: "#18221E",
    groundHex: "#26332D",
    groundTrimHex: "#3A3936",
    particleHex: "#9AC9E8",
    particleLabel: "Moonlit spores & swirling mist",
    windFactor: -0.2,
    palette: ["#16212E", "#293C4D", "#4A6678", "#2B3C33", "#A4C6E0"],
    parallaxLayers: [
      { id: "sky", label: "Sky Dome", scrollFactor: 0.05, resolution: "3840 × 2160", description: "Storm-wracked midnight sky with pale luminous full moon." },
      { id: "mountains", label: "Distant Canopy", scrollFactor: 0.2, resolution: "3840 × 1280", description: "Dense ridge of ancient black evergreens dissolving into fog." },
      { id: "midground", label: "Middle Landscape", scrollFactor: 0.45, resolution: "3840 × 1080", description: "Moss-covered stone archways and gnarled willow trunks." },
      { id: "vegetation", label: "Foreground Vegetation", scrollFactor: 0.8, resolution: "2560 × 720", description: "Hanging Spanish moss, twisted roots, and nocturnal ferns." },
      { id: "ground", label: "Ground Platform (Bottom 20%)", scrollFactor: 1.0, resolution: "3840 × 440", description: "Damp flagstone and mossy forest clearing level for physics bodies." },
      { id: "particles", label: "Environmental Particles", scrollFactor: 1.15, resolution: "Procedural Sprite", description: "Slow-drifting ground fog ribbons and faint luminescent spores." },
    ],
  },
  {
    id: "desert_kingdom",
    name: "Desert Kingdom",
    subtitle: "Sun-Scorched Dunes & Sandstone Aqueducts",
    imageUrl: "/src/assets/images/env_desert_kingdom_1796562318480.jpg",
    atmosphere: "Late afternoon amber sun casting long shadows across ochre dunes and ancient obelisks.",
    lightingDirection: "Low-right 28° warm amber sun · Terracotta sand bounce",
    skyHex: "#B87A4B",
    fogHex: "#C9935B",
    fogDensity: 0.013,
    keyLightHex: "#FFD296",
    hemiSkyHex: "#F0B97A",
    hemiGroundHex: "#6E4728",
    groundHex: "#B8884E",
    groundTrimHex: "#7A5733",
    particleHex: "#F3CC91",
    particleLabel: "Windblown sand motes",
    windFactor: 0.48,
    palette: ["#E6AE67", "#B87A4B", "#7E4E2B", "#4F311D", "#F4D69D"],
    parallaxLayers: [
      { id: "sky", label: "Sky Dome", scrollFactor: 0.05, resolution: "3840 × 2160", description: "Warm amber dusk clouds fading to dusty bronze zenith." },
      { id: "mountains", label: "Distant Mesas", scrollFactor: 0.16, resolution: "3840 × 1280", description: "Eroded red-sandstone plateaus and distant fortress domes." },
      { id: "midground", label: "Middle Landscape", scrollFactor: 0.42, resolution: "3840 × 1080", description: "Sweeping curved dunes, ruined aqueducts, and weathered obelisks." },
      { id: "vegetation", label: "Foreground Vegetation", scrollFactor: 0.76, resolution: "2560 × 720", description: "Dry agave clusters, fractured sandstone slabs, and scrub brush." },
      { id: "ground", label: "Ground Platform (Bottom 20%)", scrollFactor: 1.0, resolution: "3840 × 440", description: "Flat compacted sandstone and wind-rippled sand arena floor." },
      { id: "particles", label: "Environmental Particles", scrollFactor: 1.2, resolution: "Procedural Sprite", description: "Horizontal streaks of fine golden desert sand and heat shimmer." },
    ],
  },
  {
    id: "frozen_kingdom",
    name: "Frozen Kingdom",
    subtitle: "Glacial Ridges & Aurora Peaks",
    imageUrl: "/src/assets/images/env_frozen_kingdom_1796562308606.jpg",
    atmosphere: "Biting alpine chill under crisp twilight skies with subtle emerald-violet aurora curtains.",
    lightingDirection: "Upper-left 40° cold silver sun · Glacial teal ice bounce",
    skyHex: "#7695B2",
    fogHex: "#9BB7CE",
    fogDensity: 0.013,
    keyLightHex: "#E8F4FF",
    hemiSkyHex: "#9ECBF0",
    hemiGroundHex: "#3C566E",
    groundHex: "#C7D9E6",
    groundTrimHex: "#557188",
    particleHex: "#FFFFFF",
    particleLabel: "Drifting alpine snowflakes",
    windFactor: -0.36,
    palette: ["#DCEAF4", "#84B2CE", "#3E6B89", "#243748", "#88E0C2"],
    parallaxLayers: [
      { id: "sky", label: "Sky Dome", scrollFactor: 0.04, resolution: "3840 × 2160", description: "Clear polar twilight sky brushed with pale aurora ribbons." },
      { id: "mountains", label: "Distant Peaks", scrollFactor: 0.17, resolution: "3840 × 1280", description: "Razor-edged snowbound granite summits and glacier ridges." },
      { id: "midground", label: "Middle Landscape", scrollFactor: 0.44, resolution: "3840 × 1080", description: "Frozen waterfall cascades, translucent turquoise ice shelves, snow pines." },
      { id: "vegetation", label: "Foreground Vegetation", scrollFactor: 0.78, resolution: "2560 × 720", description: "Snow-laden spruce boughs, icicle fringes, and frostbitten slate." },
      { id: "ground", label: "Ground Platform (Bottom 20%)", scrollFactor: 1.0, resolution: "3840 × 440", description: "Flat packed snow and glazed glacial stone siege ground." },
      { id: "particles", label: "Environmental Particles", scrollFactor: 1.18, resolution: "Procedural Sprite", description: "Multi-depth drifting snow flurries and sparkling ice crystals." },
    ],
  },
  {
    id: "volcanic_kingdom",
    name: "Volcanic Kingdom",
    subtitle: "Obsidian Calderas & Molten Rivers",
    imageUrl: "/src/assets/images/env_volcanic_kingdom_1796562309764.jpg",
    atmosphere: "Smoldering ash-filled sky lit from below by incandescent magma channels and embers.",
    lightingDirection: "Low-horizon crimson magma up-light · Ash-diffused top key",
    skyHex: "#2A1816",
    fogHex: "#3A1E18",
    fogDensity: 0.017,
    keyLightHex: "#FF9B5C",
    hemiSkyHex: "#7A4032",
    hemiGroundHex: "#4D190C",
    groundHex: "#2B2626",
    groundTrimHex: "#B5401C",
    particleHex: "#FF7833",
    particleLabel: "Rising incandescent embers & ash",
    windFactor: 0.25,
    palette: ["#1F1A1B", "#4B261E", "#C84B24", "#F49A3E", "#6F6461"],
    parallaxLayers: [
      { id: "sky", label: "Sky Dome", scrollFactor: 0.05, resolution: "3840 × 2160", description: "Choked storm clouds glowing molten orange along underbellies." },
      { id: "mountains", label: "Distant Calderas", scrollFactor: 0.19, resolution: "3840 × 1280", description: "Jagged obsidian stratovolcanoes venting smoke plumes." },
      { id: "midground", label: "Middle Landscape", scrollFactor: 0.45, resolution: "3840 × 1080", description: "Winding lava cascades carving glowing trenches through black basalt." },
      { id: "vegetation", label: "Foreground Formations", scrollFactor: 0.78, resolution: "2560 × 720", description: "Splintered volcanic spires, charred deadwood, and glowing fissures." },
      { id: "ground", label: "Ground Platform (Bottom 20%)", scrollFactor: 1.0, resolution: "3840 × 440", description: "Stable flat hexagonal basalt slab platform with warm rim lighting." },
      { id: "particles", label: "Environmental Particles", scrollFactor: 1.22, resolution: "Procedural Sprite", description: "Rising orange sparks, drifting gray volcanic ash, and heat haze." },
    ],
  },
  {
    id: "royal_kingdom",
    name: "Royal Kingdom",
    subtitle: "Gilded Citadels & Sunlit Viaducts",
    imageUrl: "/src/assets/images/env_royal_kingdom_1796562305913.jpg",
    atmosphere: "Grand golden late-afternoon light streaming over terraced vineyards and imperial stonework.",
    lightingDirection: "Upper-right 34° warm golden key · Sandstone sky bounce",
    skyHex: "#C7A777",
    fogHex: "#D5B98A",
    fogDensity: 0.01,
    keyLightHex: "#FFE3A8",
    hemiSkyHex: "#EED6A8",
    hemiGroundHex: "#5C5440",
    groundHex: "#8C826F",
    groundTrimHex: "#C9A45C",
    particleHex: "#FCE3A4",
    particleLabel: "Golden sun motes & royal pennants",
    windFactor: 0.12,
    palette: ["#E8C987", "#C9A45C", "#787061", "#414A35", "#272A30"],
    parallaxLayers: [
      { id: "sky", label: "Sky Dome", scrollFactor: 0.05, resolution: "3840 × 2160", description: "Luminous golden hour clouds pierced by angled volumetric sunbeams." },
      { id: "mountains", label: "Distant Peaks", scrollFactor: 0.16, resolution: "3840 × 1280", description: "Warm hazy mountain ridges framing the high imperial spires." },
      { id: "midground", label: "Middle Landscape", scrollFactor: 0.42, resolution: "3840 × 1080", description: "Multi-tiered stone viaducts, cypress terraces, and distant fortified keeps." },
      { id: "vegetation", label: "Foreground Framing", scrollFactor: 0.76, resolution: "2560 × 720", description: "Old olive trees, carved stone balustrades, and vineyard walls." },
      { id: "ground", label: "Ground Platform (Bottom 20%)", scrollFactor: 1.0, resolution: "3840 × 440", description: "Flat dressed limestone siege courtyard trimmed with antique bronze." },
      { id: "particles", label: "Environmental Particles", scrollFactor: 1.1, resolution: "Procedural Sprite", description: "Floating golden dust motes and faint distant banner flutter." },
    ],
  },
];

export interface ColorSwatch {
  name: string;
  role: string;
  allocation: string;
  hex: string;
  usage: string;
}

export const COLOR_PALETTE: ColorSwatch[] = [
  { name: "Obsidian Charcoal", role: "Dominant Canvas", allocation: "60% Canvas", hex: "#121215", usage: "Primary interface canvas, viewport framing, and backdrop grounding." },
  { name: "Weathered Basalt", role: "Structural Surface", allocation: "30% Surface", hex: "#1B1C20", usage: "Stone panels, asset drawers, manifest tables, and modal surfaces." },
  { name: "Aged Slate", role: "Elevated Surface", allocation: "30% Surface", hex: "#26282E", usage: "Interactive tabs, active rows, and recessed weapon bays." },
  { name: "Parchment Ivory", role: "Primary Typography", allocation: "30% Surface", hex: "#EDE6D6", usage: "High-contrast headings and body copy (13.4:1 contrast on charcoal)." },
  { name: "Muted Pewter", role: "Secondary Metadata", allocation: "30% Surface", hex: "#9A968E", usage: "Technical annotations, separator characters, and axis ticks." },
  { name: "Antique Gold", role: "Primary Accent", allocation: "10% Accent", hex: "#C9A45C", usage: "Borders, heraldic trim, active CTA highlights, and star ratings." },
  { name: "Ember Crimson", role: "Destruction / Alert", allocation: "10% Accent", hex: "#C84B31", usage: "Fireball impact telemetry, heavy damage alerts, and fire buttons." },
  { name: "Frost Azure", role: "Arcane / Ice State", allocation: "10% Accent", hex: "#62A9C7", usage: "Ice and lightning trajectory curves, crystal resonance highlights." },
];

export interface DestructibleMaterialSpec {
  id: MaterialId;
  name: string;
  massDensity: number; // kg/m^3
  durability: number; // HP
  restitution: number; // bounciness 0..1
  friction: number;
  fractureImpulse: number; // N*s
  baseHex: string;
  accentHex: string;
  roughness: number;
  metalness: number;
  normalNote: string;
  slightlyDamagedNote: string;
  heavilyDamagedNote: string;
  fragmentsNote: string;
  debrisNote: string;
  weakAgainst: string;
}

export const DESTRUCTIBLE_MATERIALS: DestructibleMaterialSpec[] = [
  {
    id: "wood",
    name: "Wooden Planks",
    massDensity: 650,
    durability: 100,
    restitution: 0.28,
    friction: 0.62,
    fractureImpulse: 38,
    baseHex: "#7A5636",
    accentHex: "#4D331D",
    roughness: 0.82,
    metalness: 0.04,
    normalNote: "Aged oak planks with bevelled edges, grain knots, and wrought-iron nail heads.",
    slightlyDamagedNote: "Surface splintering along wood grain and loosened iron fasteners.",
    heavilyDamagedNote: "Deep diagonal splits exposing pale inner timber fibers ready to snap.",
    fragmentsNote: "Jagged triangular oak splinters and broken dowel ends.",
    debrisNote: "Fine sawdust puffs and tumbling bark chips.",
    weakAgainst: "Fireball (2.2× burn & ignition)",
  },
  {
    id: "stone",
    name: "Stone Bricks",
    massDensity: 2400,
    durability: 260,
    restitution: 0.14,
    friction: 0.78,
    fractureImpulse: 95,
    baseHex: "#7A7B7E",
    accentHex: "#4D4E52",
    roughness: 0.9,
    metalness: 0.05,
    normalNote: "Ashlar-cut limestone masonry with recessed mortar joints and mossy pitting.",
    slightlyDamagedNote: "Chipped corners, spalled mortar seams, and hairline radial cracks.",
    heavilyDamagedNote: "Deep spiderwebbed fissures with missing corner chunks and exposed rubble.",
    fragmentsNote: "Angular granite wedges and fractured ashlar masonry chunks.",
    debrisNote: "Heavy limestone dust clouds and pebble showers.",
    weakAgainst: "Heavy Iron Ball (1.8× armor crush)",
  },
  {
    id: "red_brick",
    name: "Red Bricks",
    massDensity: 1920,
    durability: 190,
    restitution: 0.18,
    friction: 0.74,
    fractureImpulse: 72,
    baseHex: "#8C4233",
    accentHex: "#5C2A21",
    roughness: 0.86,
    metalness: 0.02,
    normalNote: "Kiln-fired medieval clay bricks laid in running bond with pale lime mortar.",
    slightlyDamagedNote: "Crumbled lime mortar joints and scored terracotta faces.",
    heavilyDamagedNote: "Collapsed half-bricks separating along stepped masonry fault lines.",
    fragmentsNote: "Snapped half-bricks and terracotta shards.",
    debrisNote: "Warm rust-red brick dust and mortar grit.",
    weakAgainst: "Stone Ball & Iron Ball (1.4× impact)",
  },
  {
    id: "metal",
    name: "Metal Blocks",
    massDensity: 7850,
    durability: 420,
    restitution: 0.34,
    friction: 0.44,
    fractureImpulse: 165,
    baseHex: "#565D66",
    accentHex: "#8A939E",
    roughness: 0.32,
    metalness: 0.86,
    normalNote: "Riveted forged iron plates with brushed steel highlights and hammered bevels.",
    slightlyDamagedNote: "Concave impact dents, sheared rivets, and bright scratched grooves.",
    heavilyDamagedNote: "Buckled armor plates torn along weld seams with scorched edges.",
    fragmentsNote: "Curled sheared iron strips, popped bolts, and bent corner brackets.",
    debrisNote: "Hot orange friction sparks and dark iron scale.",
    weakAgainst: "Lightning Orb (2.4× conductive overload)",
  },
  {
    id: "ice",
    name: "Ice Blocks",
    massDensity: 917,
    durability: 120,
    restitution: 0.22,
    friction: 0.08,
    fractureImpulse: 44,
    baseHex: "#7EC2DC",
    accentHex: "#D2F2FF",
    roughness: 0.14,
    metalness: 0.08,
    normalNote: "Translucent glacial ice blocks with trapped air bubbles and frosted bevels.",
    slightlyDamagedNote: "Internal white stress fractures refracting cold cyan specular lines.",
    heavilyDamagedNote: "Shatter-lattice cracks running end-to-end with wet melted seams.",
    fragmentsNote: "Sharp translucent diamond icicles and frozen slabs.",
    debrisNote: "Crystalline frost mist and glinting ice powder.",
    weakAgainst: "Fireball (2.5× thermal shatter)",
  },
  {
    id: "glass",
    name: "Glass Blocks",
    massDensity: 2500,
    durability: 55,
    restitution: 0.12,
    friction: 0.18,
    fractureImpulse: 22,
    baseHex: "#9CC9CC",
    accentHex: "#E8FBFC",
    roughness: 0.08,
    metalness: 0.12,
    normalNote: "Medieval leaded crown-glass panels framed in thin dark pewter cames.",
    slightlyDamagedNote: "Star-shaped percussion bullseye with concentric stress rings.",
    heavilyDamagedNote: "Dense mosaic crazing barely held inside the warped lead frame.",
    fragmentsNote: "Razor-edged specular glass shards reflecting sky highlights.",
    debrisNote: "Fine glittering silica spray.",
    weakAgainst: "Any Projectile (3.0× brittle shatter)",
  },
  {
    id: "crystal",
    name: "Magical Crystal",
    massDensity: 3100,
    durability: 310,
    restitution: 0.48,
    friction: 0.35,
    fractureImpulse: 118,
    baseHex: "#4D7FB8",
    accentHex: "#A4D8FF",
    roughness: 0.18,
    metalness: 0.25,
    normalNote: "Faceted arcane quartz monolith with luminous internal energy veins and gold runes.",
    slightlyDamagedNote: "Glowing fault lines leaking sapphire energy pulses.",
    heavilyDamagedNote: "Unstable luminescent fissures arcing before harmonic rupture.",
    fragmentsNote: "Glowing hexagonal crystal prisms tumbling with light trails.",
    debrisNote: "Suspended arcane motes and prismatic energy sparks.",
    weakAgainst: "Magical Energy Orb (2.2× harmonic resonance)",
  },
];

export interface CastleComponentSpec {
  id: string;
  name: string;
  dimensions: string;
  bodyType: "Static Anchor" | "Dynamic Rigid" | "Compound Joint" | "Decorative / Secondary";
  materials: string;
  physicsRole: string;
  description: string;
}

export const CASTLE_COMPONENTS: CastleComponentSpec[] = [
  { id: "tower", name: "Watchtower Segment", dimensions: "256 × 512 px", bodyType: "Dynamic Rigid", materials: "Stone / Red Brick", physicsRole: "High center-of-mass stackable turret core", description: "Machicolated vertical drum with narrow arrow slits and crenellated crown." },
  { id: "pillar", name: "Load-Bearing Pillar", dimensions: "96 × 320 px", bodyType: "Dynamic Rigid", materials: "Stone / Wood / Ice", physicsRole: "Primary vertical compressive column; snapping triggers roof collapse", description: "Fluted stone or iron-banded oak column with bevelled capital and plinth." },
  { id: "beam", name: "Wooden Crossbeam", dimensions: "384 × 64 px", bodyType: "Dynamic Rigid", materials: "Wood / Reinforced Metal", physicsRole: "Horizontal lintel spanning two pillars; transfers shear torque", description: "Heavy hewn timber girder with iron strap brackets at both ends." },
  { id: "platform", name: "Stone Floor Platform", dimensions: "448 × 80 px", bodyType: "Dynamic Rigid", materials: "Stone / Metal", physicsRole: "Heavy multi-story slab creating devastating domino crush damage", description: "Corbelled ashlar deck slab supporting upper garrison tiers." },
  { id: "roof", name: "Slate Turret Roof", dimensions: "288 × 192 px", bodyType: "Dynamic Rigid", materials: "Wood + Slate", physicsRole: "Triangular polygon collider deflecting shallow-angle glancing shots", description: "Steep pitched medieval slate cone crowned with an antique bronze finial." },
  { id: "window", name: "Arched Lancet Window", dimensions: "128 × 192 px", bodyType: "Dynamic Rigid", materials: "Glass + Stone Frame", physicsRole: "Low-threshold fracture point allowing projectiles to pierce interiors", description: "Pointed gothic stone mullion housing leaded stained crown-glass panes." },
  { id: "gate", name: "Portcullis Gate", dimensions: "256 × 320 px", bodyType: "Compound Joint", materials: "Metal + Oak", physicsRole: "Reinforced chokepoint with high impulse absorption", description: "Iron-studded oak double doors braced behind a spiked wrought-iron grating." },
  { id: "bridge", name: "Timber Drawbridge", dimensions: "416 × 72 px", bodyType: "Compound Joint", materials: "Wood + Iron Chains", physicsRole: "Hinged span with tension links that snap under vertical load", description: "Planked causeway suspended by heavy forged link chains." },
  { id: "flag", name: "Heraldic Pennant Flag", dimensions: "96 × 224 px", bodyType: "Decorative / Secondary", materials: "Cloth + Timber Pole", physicsRole: "Live wind-direction indicator and victory collapse marker", description: "Weathered cloth swallowtail banner displaying kingdom heraldry." },
  { id: "wall", name: "Curtain Defensive Wall", dimensions: "224 × 256 px", bodyType: "Dynamic Rigid", materials: "Stone / Red Brick / Metal", physicsRole: "Thick outer bastion absorbing direct horizontal kinetic strikes", description: "Battered fortification wall segment with weathered battlements and merlons." },
];

export interface LauncherSpec {
  id: LauncherId;
  name: string;
  archetype: string;
  basePart: string;
  armPart: string;
  attachmentPart: string;
  velocityRange: string;
  optimalAngle: string;
  reloadSec: number;
  physicsProfile: string;
}

export const LAUNCHER_SPECS: LauncherSpec[] = [
  {
    id: "catapult",
    name: "Wooden Catapult",
    archetype: "Torsion Onager · Balanced Arc",
    basePart: "Heavy oak timber chassis with iron-rimmed spoked wheels and cross-bracing.",
    armPart: "Single-spar laminated ash throwing arm anchored in twisted hemp torsion skein.",
    attachmentPart: "Iron-banded carved wooden spoon cup pivoting at the arm tip.",
    velocityRange: "16 – 34 m/s",
    optimalAngle: "30° – 58°",
    reloadSec: 1.8,
    physicsProfile: "Reliable mid-range ballistic arc with responsive power modulation and crisp release.",
  },
  {
    id: "trebuchet",
    name: "Counterweight Trebuchet",
    archetype: "Gravity Lever · High-Mass Siege",
    basePart: "Tall triangular A-frame timber trestle with ground-anchored iron stakes.",
    armPart: "Asymmetric 4:1 ratio throwing beam driven by a hinged stone-filled counterweight box.",
    attachmentPart: "Braided hemp sling pouch releasing from a curved iron finger pin at apex.",
    velocityRange: "20 – 42 m/s",
    optimalAngle: "38° – 68°",
    reloadSec: 2.6,
    physicsProfile: "Maximum kinetic energy and steep plunging trajectories that crush fortress roofs.",
  },
  {
    id: "slingshot",
    name: "Heavy Siege Slingshot",
    archetype: "Elastic Fork · High-Velocity Precision",
    basePart: "Reinforced iron-collar Y-fork oak stanchion bolted to a stone ballast plinth.",
    armPart: "Dual high-tensile laminated horn-and-sinew elastic torsion cords.",
    attachmentPart: "Stitched ox-leather projectile cradle with brass pull ring.",
    velocityRange: "22 – 40 m/s",
    optimalAngle: "14° – 52°",
    reloadSec: 1.2,
    physicsProfile: "Low flat line-of-sight shots ideal for sniping load-bearing pillars and glass windows.",
  },
];

export interface ProjectileSpec {
  id: ProjectileId;
  name: string;
  massKg: number;
  radiusM: number;
  drag: number;
  colorHex: string;
  emissiveHex: string;
  trailStyle: string;
  impactEffect: string;
  specialAbility: string;
  bestAgainst: string;
}

export const PROJECTILE_SPECS: ProjectileSpec[] = [
  {
    id: "stone_ball",
    name: "Standard Stone Ball",
    massKg: 42,
    radiusM: 0.42,
    drag: 0.015,
    colorHex: "#8B8A84",
    emissiveHex: "#000000",
    trailStyle: "Chalky limestone dust puffs and pale velocity ribbon",
    impactEffect: "Radial stone dust burst and angular pebble spray",
    specialAbility: "Balanced kinetic impulse with zero cooldown",
    bestAgainst: "Wood, Red Brick, Glass",
  },
  {
    id: "iron_ball",
    name: "Heavy Iron Ball",
    massKg: 98,
    radiusM: 0.45,
    drag: 0.01,
    colorHex: "#3E434A",
    emissiveHex: "#181C22",
    trailStyle: "Dense dark smoke wisp and metallic whistling shockwave",
    impactEffect: "Heavy ground tremor, orange friction sparks, deep penetration",
    specialAbility: "2.1× momentum transfer; punches straight through first wall",
    bestAgainst: "Stone Bricks, Metal Gates",
  },
  {
    id: "fireball",
    name: "Fireball",
    massKg: 34,
    radiusM: 0.44,
    drag: 0.018,
    colorHex: "#E86A28",
    emissiveHex: "#FF5511",
    trailStyle: "Luminous ember wake with curling black soot plumes",
    impactEffect: "Thermal shockwave ring, lingering flames, and ignition blast",
    specialAbility: "Explosive AoE radius ignites timber and melts ice immediately",
    bestAgainst: "Wooden Planks, Ice Blocks",
  },
  {
    id: "ice_ball",
    name: "Ice Ball",
    massKg: 48,
    radiusM: 0.43,
    drag: 0.014,
    colorHex: "#7BC9E6",
    emissiveHex: "#3A9BC4",
    trailStyle: "Frost vapor ribbon and shimmering diamond ice crystals",
    impactEffect: "Cryo shatter wave that makes adjacent masonry brittle",
    specialAbility: "Freezes joints and lowers fracture threshold of nearby stone by 35%",
    bestAgainst: "Red Brick, Stone Pillars",
  },
  {
    id: "arcane_orb",
    name: "Magical Energy Orb",
    massKg: 28,
    radiusM: 0.41,
    drag: 0.006,
    colorHex: "#4E8FE0",
    emissiveHex: "#3878D8",
    trailStyle: "Runic sapphire spiral ribbons and suspended arcane sparks",
    impactEffect: "Gravity-pulse shockwave lifting nearby debris before collapse",
    specialAbility: "Low air drag and radial concussive impulse across 3.5m radius",
    bestAgainst: "Magical Crystal, Clustered Towers",
  },
  {
    id: "lightning_orb",
    name: "Lightning Orb",
    massKg: 32,
    radiusM: 0.4,
    drag: 0.008,
    colorHex: "#A8E0FF",
    emissiveHex: "#62C2FF",
    trailStyle: "Crackling jagged cyan plasma arcs trailing ozone sparks",
    impactEffect: "Forked chain-lightning discharge jumping across metallic blocks",
    specialAbility: "Conducts 2.4× damage through connected Metal and Crystal blocks",
    bestAgainst: "Metal Blocks, Crystal Cores",
  },
];

export interface VfxSpec {
  id: string;
  name: string;
  emitterType: string;
  particleCount: string;
  palette: string[];
  description: string;
}

export const VFX_SPECS: VfxSpec[] = [
  { id: "dust", name: "Dust", emitterType: "Expanding Radial Cloud", particleCount: "18–32 sprites", palette: ["#B8AD99", "#8E8473", "#5F584D"], description: "Soft billowed silt puffs spawned on ground impacts and collapsing masonry." },
  { id: "smoke", name: "Smoke", emitterType: "Buoyant Curl Plume", particleCount: "14–24 sprites", palette: ["#4A494D", "#2E2E32", "#1A1A1E"], description: "Rising dark charcoal curls drifting downwind from fireballs and volcanic vents." },
  { id: "sparks", name: "Sparks", emitterType: "High-Velocity Ballistic", particleCount: "24–48 streaks", palette: ["#FFF2B8", "#F5A63B", "#D9521E"], description: "Stretched motion-blurred glowing streaks ricocheting off forged iron plates." },
  { id: "fire", name: "Fire", emitterType: "Additive Flame Tongue", particleCount: "20–36 tongues", palette: ["#FFF4C4", "#F7962E", "#C83B1B"], description: "Flickering layered flame sprites illuminating adjacent stone surfaces." },
  { id: "ice_fragments", name: "Ice Fragments", emitterType: "Rotating Shard Burst", particleCount: "16–28 shards", palette: ["#E8FAFF", "#8FD3ED", "#428EB5"], description: "Translucent specular crystal splinters catching directional sunlight." },
  { id: "stone_debris", name: "Stone Debris", emitterType: "Gravity Rigid Chunks", particleCount: "12–22 chunks", palette: ["#96989C", "#6E7075", "#48494D"], description: "Tumbling angular masonry rubble bouncing on the ground platform." },
  { id: "wooden_fragments", name: "Wooden Fragments", emitterType: "Spinning Splinter Fan", particleCount: "14–26 splinters", palette: ["#A0754B", "#734F2E", "#4A301A"], description: "Elongated oak splinters tumbling rapidly with high angular velocity." },
  { id: "magical_energy", name: "Magical Energy", emitterType: "Orbital Rune Swirl", particleCount: "22–40 motes", palette: ["#CFEAFF", "#5CA0E8", "#2B5B9E"], description: "Luminous harmonic rings and drifting glyphs from arcane impacts." },
  { id: "victory", name: "Victory Celebrations", emitterType: "Gilded Banner & Spark Shower", particleCount: "40–70 motes", palette: ["#FCE4A6", "#C9A45C", "#E88A38"], description: "Ascending antique gold leaf embers and heraldic pennant fanfare." },
];

export interface ManifestRow {
  assetName: string;
  fileName: string;
  category:
    | "Environments"
    | "Destructible Walls"
    | "Castle Modules"
    | "Launchers"
    | "Projectiles"
    | "Characters & Badges"
    | "Visual Effects"
    | "UI Elements";
  resolution: string;
  format: "JPG / WebP" | "PNG (Alpha)" | "Procedural Canvas" | "SVG / WebP" | "Sprite Atlas PNG";
  usage: string;
  sourceMethod: string;
  license: string;
}

export const ASSET_MANIFEST: ManifestRow[] = [
  { assetName: "Green Valley Panorama", fileName: "env_green_valley_4k.webp", category: "Environments", resolution: "3840 × 2160", format: "JPG / WebP", usage: "World 1 backdrop & parallax master", sourceMethod: "AI Generated Original Artwork", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Dark Forest Panorama", fileName: "env_dark_forest_4k.webp", category: "Environments", resolution: "3840 × 2160", format: "JPG / WebP", usage: "World 2 nocturnal backdrop", sourceMethod: "AI Generated Original Artwork", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Desert Kingdom Panorama", fileName: "env_desert_kingdom_4k.webp", category: "Environments", resolution: "3840 × 2160", format: "JPG / WebP", usage: "World 3 sandstone dusk backdrop", sourceMethod: "AI Generated Original Artwork", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Frozen Kingdom Panorama", fileName: "env_frozen_kingdom_4k.webp", category: "Environments", resolution: "3840 × 2160", format: "JPG / WebP", usage: "World 4 glacial backdrop", sourceMethod: "AI Generated Original Artwork", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Volcanic Kingdom Panorama", fileName: "env_volcanic_kingdom_4k.webp", category: "Environments", resolution: "3840 × 2160", format: "JPG / WebP", usage: "World 5 caldera backdrop", sourceMethod: "AI Generated Original Artwork", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Royal Kingdom Panorama", fileName: "env_royal_kingdom_4k.webp", category: "Environments", resolution: "3840 × 2160", format: "JPG / WebP", usage: "World 6 imperial finale backdrop", sourceMethod: "AI Generated Original Artwork", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Wooden Planks (3 States + Fragments)", fileName: "mat_wood_plank_sheet.png", category: "Destructible Walls", resolution: "1024 × 512", format: "Procedural Canvas", usage: "Timber rigid physics bodies & debris", sourceMethod: "Procedural PBR Canvas Pipeline", license: "MIT / Original Procedural" },
  { assetName: "Stone Bricks (3 States + Fragments)", fileName: "mat_stone_brick_sheet.png", category: "Destructible Walls", resolution: "1024 × 512", format: "Procedural Canvas", usage: "Ashlar masonry blocks & rubble", sourceMethod: "Procedural PBR Canvas Pipeline", license: "MIT / Original Procedural" },
  { assetName: "Red Bricks (3 States + Fragments)", fileName: "mat_red_brick_sheet.png", category: "Destructible Walls", resolution: "1024 × 512", format: "Procedural Canvas", usage: "Kiln-fired brick walls & mortar dust", sourceMethod: "Procedural PBR Canvas Pipeline", license: "MIT / Original Procedural" },
  { assetName: "Metal Blocks (3 States + Fragments)", fileName: "mat_metal_plate_sheet.png", category: "Destructible Walls", resolution: "1024 × 512", format: "Procedural Canvas", usage: "Riveted iron reinforcement blocks", sourceMethod: "Procedural PBR Canvas Pipeline", license: "MIT / Original Procedural" },
  { assetName: "Ice Blocks (3 States + Fragments)", fileName: "mat_ice_block_sheet.png", category: "Destructible Walls", resolution: "1024 × 512", format: "Procedural Canvas", usage: "Low-friction glacial blocks", sourceMethod: "Procedural PBR Canvas Pipeline", license: "MIT / Original Procedural" },
  { assetName: "Glass Blocks (3 States + Fragments)", fileName: "mat_glass_pane_sheet.png", category: "Destructible Walls", resolution: "1024 × 512", format: "Procedural Canvas", usage: "Brittle leaded crown-glass panels", sourceMethod: "Procedural PBR Canvas Pipeline", license: "MIT / Original Procedural" },
  { assetName: "Magical Crystal (3 States + Fragments)", fileName: "mat_arcane_crystal_sheet.png", category: "Destructible Walls", resolution: "1024 × 512", format: "Procedural Canvas", usage: "Glowing high-restitution fortress cores", sourceMethod: "Procedural PBR Canvas Pipeline", license: "MIT / Original Procedural" },
  { assetName: "Modular Watchtower Drum", fileName: "castle_tower_mod.png", category: "Castle Modules", resolution: "256 × 512", format: "PNG (Alpha)", usage: "Stackable turret physics assembly", sourceMethod: "Composite 3D PBR / Vector Render", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Load-Bearing Pillar", fileName: "castle_pillar_mod.png", category: "Castle Modules", resolution: "96 × 320", format: "PNG (Alpha)", usage: "Vertical structural support column", sourceMethod: "Composite 3D PBR / Vector Render", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Wooden Crossbeam Lintel", fileName: "castle_beam_wood.png", category: "Castle Modules", resolution: "384 × 64", format: "PNG (Alpha)", usage: "Horizontal shear-bearing span", sourceMethod: "Composite 3D PBR / Vector Render", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Corbelled Stone Platform", fileName: "castle_platform_stone.png", category: "Castle Modules", resolution: "448 × 80", format: "PNG (Alpha)", usage: "Multi-story floor deck slab", sourceMethod: "Composite 3D PBR / Vector Render", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Pitched Slate Turret Roof", fileName: "castle_roof_slate.png", category: "Castle Modules", resolution: "288 × 192", format: "PNG (Alpha)", usage: "Angled deflective roof polygon", sourceMethod: "Composite 3D PBR / Vector Render", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Lancet Stained Window", fileName: "castle_window_lancet.png", category: "Castle Modules", resolution: "128 × 192", format: "PNG (Alpha)", usage: "Fragile interior breach aperture", sourceMethod: "Composite 3D PBR / Vector Render", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Portcullis Fortress Gate", fileName: "castle_gate_portcullis.png", category: "Castle Modules", resolution: "256 × 320", format: "PNG (Alpha)", usage: "Reinforced chokepoint compound body", sourceMethod: "Composite 3D PBR / Vector Render", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Chained Timber Drawbridge", fileName: "castle_bridge_draw.png", category: "Castle Modules", resolution: "416 × 72", format: "PNG (Alpha)", usage: "Hinged joint bridge platform", sourceMethod: "Composite 3D PBR / Vector Render", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Heraldic Pennant Flag", fileName: "castle_flag_heraldic.png", category: "Castle Modules", resolution: "96 × 224", format: "PNG (Alpha)", usage: "Wind direction & capture target", sourceMethod: "Composite 3D PBR / Vector Render", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Curtain Defensive Wall", fileName: "castle_wall_bastion.png", category: "Castle Modules", resolution: "224 × 256", format: "PNG (Alpha)", usage: "Primary outer stone parapet", sourceMethod: "Composite 3D PBR / Vector Render", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Wooden Catapult (Base + Arm + Cup)", fileName: "launcher_catapult_rig.png", category: "Launchers", resolution: "512 × 512", format: "PNG (Alpha)", usage: "Animated torsion siege engine rig", sourceMethod: "Composite 3D PBR Model", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Counterweight Trebuchet Rig", fileName: "launcher_trebuchet_rig.png", category: "Launchers", resolution: "640 × 640", format: "PNG (Alpha)", usage: "Animated gravity lever siege engine", sourceMethod: "Composite 3D PBR Model", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Heavy Siege Slingshot Rig", fileName: "launcher_slingshot_rig.png", category: "Launchers", resolution: "512 × 512", format: "PNG (Alpha)", usage: "Animated elastic precision launcher", sourceMethod: "Composite 3D PBR Model", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Projectile Pack (6 Orbs + Trails)", fileName: "projectiles_6pack_atlas.png", category: "Projectiles", resolution: "1024 × 1024", format: "Sprite Atlas PNG", usage: "All 6 ammo bodies, trails & HUD icons", sourceMethod: "Procedural PBR & Custom Vector", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Knight Avatars & Profile Icons", fileName: "avatars_knights_set.svg", category: "Characters & Badges", resolution: "512 × 512", format: "SVG / WebP", usage: "Player portraits & leaderboard profiles", sourceMethod: "Custom Heraldic Vector System", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Six Kingdom Heraldic Crests", fileName: "badges_kingdoms_6x.svg", category: "Characters & Badges", resolution: "512 × 512", format: "SVG / WebP", usage: "World selection emblems & banners", sourceMethod: "Custom Heraldic Vector System", license: "Original Studio IP (Commercial Free)" },
  { assetName: "Rank Insignia & Achievement Medals", fileName: "medals_ranks_atlas.svg", category: "Characters & Badges", resolution: "512 × 512", format: "SVG / WebP", usage: "Campaign progression & victory screen", sourceMethod: "Custom Heraldic Vector System", license: "Original Studio IP (Commercial Free)" },
  { assetName: "VFX Particle Sprite Sheet (9 FX)", fileName: "vfx_destruction_atlas.png", category: "Visual Effects", resolution: "2048 × 2048", format: "Sprite Atlas PNG", usage: "Dust, smoke, sparks, fire, shards, victory", sourceMethod: "Procedural Canvas Particle Engine", license: "MIT / Original Procedural" },
  { assetName: "Antique Gold & Stone UI Kit", fileName: "ui_medieval_chrome.svg", category: "UI Elements", resolution: "Vector / 2×", format: "SVG / WebP", usage: "Panels, borders, buttons, HUD telemetry", sourceMethod: "Custom Design System Components", license: "Original Studio IP (Commercial Free)" },
];
