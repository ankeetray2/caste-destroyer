import { KingdomId, LauncherId, MaterialId, ProjectileId } from "./siegeData";

export type BlockShape = "rect" | "roof" | "pillar" | "beam" | "tower" | "gate" | "flag";

export interface CastleBlockBlueprint {
  /** Horizontal offset relative to castle origin X (in logical arena px, world width 1400, ground Y = 640) */
  dx: number;
  /** Bottom elevation above ground Y=640 (0 = sits directly flush on ground) */
  dyFromGround: number;
  w: number;
  h: number;
  material: MaterialId;
  shape?: BlockShape;
  isTargetCore?: boolean;
}

export interface CampaignLevel {
  id: string;
  levelNumber: number; // 1..30
  kingdomId: KingdomId;
  stageInKingdom: number; // 1..5
  name: string;
  subtitle: string;
  difficulty: "Novice" | "Standard" | "Veteran" | "Siege Master" | "Legendary";
  launcher: LauncherId;
  projectiles: ProjectileId[];
  targetDestructionPct: number; // 1-star threshold (default 60)
  twoStarPct: number; // default 80
  threeStarPct: number; // default 95
  wind: number; // horizontal air acceleration factor
  gravityScale: number;
  blocks: CastleBlockBlueprint[];
}

/**
 * Helper: build a clean, gravity-stable multi-tier medieval bay.
 * Every piece sits flush on the supporting piece below it so structures
 * remain 100% motionless before the first projectile launch!
 */
function buildTowerBay(
  centerX: number,
  tiers: number,
  width: number,
  pillarMat: MaterialId,
  beamMat: MaterialId,
  coreMat: MaterialId | null,
  withRoof = true,
  baseY = 0,
): CastleBlockBlueprint[] {
  const blocks: CastleBlockBlueprint[] = [];
  const pillarW = 26;
  const pillarH = 82;
  const beamH = 22;
  const halfSpan = width / 2 - pillarW / 2 - 4;
  let curY = baseY;

  for (let t = 0; t < tiers; t++) {
    // Left & right load-bearing pillars
    blocks.push({ dx: centerX - halfSpan, dyFromGround: curY, w: pillarW, h: pillarH, material: pillarMat, shape: "pillar" });
    blocks.push({ dx: centerX + halfSpan, dyFromGround: curY, w: pillarW, h: pillarH, material: pillarMat, shape: "pillar" });

    // Optional interior core block (glass window, crystal, or crate)
    if (coreMat && t < tiers) {
      const cw = Math.min(44, width - pillarW * 2 - 18);
      if (cw >= 24) {
        blocks.push({
          dx: centerX,
          dyFromGround: curY,
          w: cw,
          h: 46,
          material: coreMat,
          shape: "rect",
          isTargetCore: coreMat === "crystal" || t === 0,
        });
      }
    }

    curY += pillarH;
    // Horizontal lintel beam spanning both pillars
    blocks.push({ dx: centerX, dyFromGround: curY, w: width, h: beamH, material: beamMat, shape: "beam" });
    curY += beamH;
  }

  if (withRoof) {
    blocks.push({
      dx: centerX,
      dyFromGround: curY,
      w: width + 10,
      h: 44,
      material: beamMat === "metal" ? "stone" : beamMat,
      shape: "roof",
    });
  }
  return blocks;
}

function buildWallStack(
  centerX: number,
  rows: number,
  w: number,
  h: number,
  material: MaterialId,
  baseY = 0,
): CastleBlockBlueprint[] {
  const out: CastleBlockBlueprint[] = [];
  for (let r = 0; r < rows; r++) {
    out.push({ dx: centerX, dyFromGround: baseY + r * h, w, h, material, shape: "rect" });
  }
  return out;
}

export const KINGDOM_ORDER: KingdomId[] = [
  "green_valley",
  "dark_forest",
  "desert_kingdom",
  "frozen_kingdom",
  "volcanic_kingdom",
  "royal_kingdom",
];

export const CAMPAIGN_LEVELS: CampaignLevel[] = [
  // ==================== KINGDOM 1: GREEN VALLEY (Levels 1-5) ====================
  {
    id: "gv-1",
    levelNumber: 1,
    kingdomId: "green_valley",
    stageInKingdom: 1,
    name: "Timber Outpost",
    subtitle: "Wooden watchtower overlooking the meadow road.",
    difficulty: "Novice",
    launcher: "catapult",
    projectiles: ["stone_ball", "stone_ball", "fireball", "stone_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0,
    gravityScale: 1.0,
    blocks: [
      ...buildTowerBay(0, 2, 130, "wood", "wood", "glass", true),
      ...buildWallStack(-95, 2, 34, 42, "wood"),
    ],
  },
  {
    id: "gv-2",
    levelNumber: 2,
    kingdomId: "green_valley",
    stageInKingdom: 2,
    name: "Meadow Gatehouse",
    subtitle: "Dual oak bastions connected by a timber bridge.",
    difficulty: "Novice",
    launcher: "catapult",
    projectiles: ["stone_ball", "fireball", "stone_ball", "iron_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.02,
    gravityScale: 1.0,
    blocks: [
      ...buildTowerBay(-78, 2, 118, "wood", "wood", "glass", true),
      ...buildTowerBay(78, 2, 118, "wood", "stone", "wood", true),
      { dx: 0, dyFromGround: 0, w: 32, h: 68, material: "wood", shape: "gate" },
    ],
  },
  {
    id: "gv-3",
    levelNumber: 3,
    kingdomId: "green_valley",
    stageInKingdom: 3,
    name: "Riverstone Keep",
    subtitle: "Ashlar limestone lower foundation beneath wooden barracks.",
    difficulty: "Standard",
    launcher: "catapult",
    projectiles: ["stone_ball", "iron_ball", "fireball", "stone_ball", "stone_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.03,
    gravityScale: 1.0,
    blocks: [
      ...buildWallStack(-130, 3, 36, 44, "stone"),
      ...buildTowerBay(0, 2, 146, "stone", "wood", "red_brick", false),
      ...buildTowerBay(0, 1, 108, "wood", "wood", "glass", true, 208),
    ],
  },
  {
    id: "gv-4",
    levelNumber: 4,
    kingdomId: "green_valley",
    stageInKingdom: 4,
    name: "Orchard Redoubt",
    subtitle: "Brick courtyard shielding a tall central timber belltower.",
    difficulty: "Standard",
    launcher: "slingshot",
    projectiles: ["stone_ball", "iron_ball", "fireball", "stone_ball", "arcane_orb"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: -0.02,
    gravityScale: 1.0,
    blocks: [
      ...buildTowerBay(-110, 1, 100, "red_brick", "wood", "glass", true),
      ...buildTowerBay(10, 3, 120, "stone", "wood", "wood", true),
      ...buildTowerBay(125, 1, 96, "red_brick", "wood", "glass", true),
    ],
  },
  {
    id: "gv-5",
    levelNumber: 5,
    kingdomId: "green_valley",
    stageInKingdom: 5,
    name: "Highland Citadel",
    subtitle: "The Valley Warden's stone stronghold and flag spire.",
    difficulty: "Standard",
    launcher: "trebuchet",
    projectiles: ["iron_ball", "fireball", "stone_ball", "iron_ball", "arcane_orb"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.04,
    gravityScale: 1.0,
    blocks: [
      ...buildWallStack(-165, 3, 36, 46, "stone"),
      ...buildTowerBay(-68, 2, 120, "stone", "stone", "red_brick", true),
      ...buildTowerBay(74, 3, 128, "stone", "wood", "crystal", true),
    ],
  },

  // ==================== KINGDOM 2: DARK FOREST (Levels 6-10) ====================
  {
    id: "df-1",
    levelNumber: 6,
    kingdomId: "dark_forest",
    stageInKingdom: 1,
    name: "Briar Watch",
    subtitle: "Gnarled timber tower veiled in nocturnal mist.",
    difficulty: "Standard",
    launcher: "catapult",
    projectiles: ["fireball", "stone_ball", "stone_ball", "arcane_orb"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: -0.04,
    gravityScale: 1.0,
    blocks: [
      ...buildTowerBay(-64, 2, 118, "wood", "wood", "glass", true),
      ...buildTowerBay(64, 2, 118, "stone", "wood", "glass", true),
    ],
  },
  {
    id: "df-2",
    levelNumber: 7,
    kingdomId: "dark_forest",
    stageInKingdom: 2,
    name: "Moonlit Cloister",
    subtitle: "Stained-glass sanctuary buttressed by ancient moss stone.",
    difficulty: "Standard",
    launcher: "slingshot",
    projectiles: ["stone_ball", "arcane_orb", "fireball", "iron_ball", "stone_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: -0.05,
    gravityScale: 1.0,
    blocks: [
      ...buildWallStack(-140, 3, 34, 44, "stone"),
      ...buildTowerBay(-32, 2, 128, "stone", "wood", "glass", true),
      ...buildTowerBay(102, 2, 112, "wood", "stone", "crystal", true),
    ],
  },
  {
    id: "df-3",
    levelNumber: 8,
    kingdomId: "dark_forest",
    stageInKingdom: 3,
    name: "Hollow Bastion",
    subtitle: "Multi-tiered dark oak gallery reinforced with iron bands.",
    difficulty: "Veteran",
    launcher: "trebuchet",
    projectiles: ["fireball", "lightning_orb", "iron_ball", "stone_ball", "arcane_orb"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: -0.06,
    gravityScale: 1.0,
    blocks: [
      ...buildWallStack(-156, 3, 36, 48, "metal"),
      ...buildTowerBay(-40, 3, 120, "wood", "stone", "glass", true),
      ...buildTowerBay(96, 2, 120, "stone", "metal", "wood", true),
    ],
  },
  {
    id: "df-4",
    levelNumber: 9,
    kingdomId: "dark_forest",
    stageInKingdom: 4,
    name: "Arcane Barrow",
    subtitle: "Glowing crystal pillars anchored deep in the forest floor.",
    difficulty: "Veteran",
    launcher: "catapult",
    projectiles: ["arcane_orb", "lightning_orb", "iron_ball", "fireball", "stone_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: -0.04,
    gravityScale: 1.0,
    blocks: [
      ...buildTowerBay(-102, 2, 110, "stone", "wood", "crystal", true),
      ...buildTowerBay(18, 3, 116, "crystal", "stone", "glass", true),
      ...buildTowerBay(138, 2, 108, "stone", "wood", "crystal", true),
    ],
  },
  {
    id: "df-5",
    levelNumber: 10,
    kingdomId: "dark_forest",
    stageInKingdom: 5,
    name: "Shadowmere Fortress",
    subtitle: "Sovereign keep of the nocturnal woodland.",
    difficulty: "Veteran",
    launcher: "trebuchet",
    projectiles: ["iron_ball", "fireball", "arcane_orb", "lightning_orb", "iron_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: -0.06,
    gravityScale: 1.0,
    blocks: [
      ...buildWallStack(-172, 4, 34, 44, "stone"),
      ...buildTowerBay(-70, 2, 124, "stone", "metal", "crystal", true),
      ...buildTowerBay(74, 3, 134, "stone", "stone", "crystal", true),
    ],
  },

  // ==================== KINGDOM 3: DESERT KINGDOM (Levels 11-15) ====================
  {
    id: "dk-1",
    levelNumber: 11,
    kingdomId: "desert_kingdom",
    stageInKingdom: 1,
    name: "Sandstone Outpost",
    subtitle: "Sun-baked red brick parapet guarding the caravan pass.",
    difficulty: "Standard",
    launcher: "catapult",
    projectiles: ["stone_ball", "iron_ball", "fireball", "stone_ball", "ice_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.08,
    gravityScale: 1.0,
    blocks: [
      ...buildTowerBay(-72, 2, 122, "red_brick", "red_brick", "wood", true),
      ...buildTowerBay(72, 2, 122, "red_brick", "stone", "glass", true),
    ],
  },
  {
    id: "dk-2",
    levelNumber: 12,
    kingdomId: "desert_kingdom",
    stageInKingdom: 2,
    name: "Aqueduct Arch",
    subtitle: "High sandstone pillars bridging an oasis vault.",
    difficulty: "Veteran",
    launcher: "slingshot",
    projectiles: ["iron_ball", "ice_ball", "stone_ball", "arcane_orb", "stone_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.1,
    gravityScale: 1.0,
    blocks: [
      ...buildTowerBay(-106, 2, 108, "red_brick", "stone", "glass", false),
      ...buildTowerBay(14, 3, 118, "stone", "red_brick", "wood", true),
      ...buildTowerBay(134, 2, 108, "red_brick", "stone", "glass", false),
    ],
  },
  {
    id: "dk-3",
    levelNumber: 13,
    kingdomId: "desert_kingdom",
    stageInKingdom: 3,
    name: "Obelisk Court",
    subtitle: "Tall masonry spires resisting gusting desert winds.",
    difficulty: "Veteran",
    launcher: "trebuchet",
    projectiles: ["iron_ball", "ice_ball", "fireball", "arcane_orb", "iron_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.12,
    gravityScale: 1.0,
    blocks: [
      ...buildWallStack(-160, 4, 36, 46, "red_brick"),
      ...buildTowerBay(-48, 3, 124, "red_brick", "stone", "crystal", true),
      ...buildTowerBay(96, 3, 124, "stone", "red_brick", "wood", true),
    ],
  },
  {
    id: "dk-4",
    levelNumber: 14,
    kingdomId: "desert_kingdom",
    stageInKingdom: 4,
    name: "Sunfire Ziggurat",
    subtitle: "Stepped terracotta fortress armored with forged bronze.",
    difficulty: "Veteran",
    launcher: "trebuchet",
    projectiles: ["lightning_orb", "iron_ball", "ice_ball", "arcane_orb", "fireball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.1,
    gravityScale: 1.0,
    blocks: [
      ...buildTowerBay(-86, 2, 128, "red_brick", "metal", "wood", false),
      ...buildTowerBay(58, 2, 128, "red_brick", "metal", "crystal", false),
      ...buildTowerBay(-14, 1, 134, "stone", "red_brick", "crystal", true, 208),
    ],
  },
  {
    id: "dk-5",
    levelNumber: 15,
    kingdomId: "desert_kingdom",
    stageInKingdom: 5,
    name: "Sultan's Citadel",
    subtitle: "Double-walled dune fortress crowned with arcane domes.",
    difficulty: "Siege Master",
    launcher: "trebuchet",
    projectiles: ["iron_ball", "lightning_orb", "ice_ball", "arcane_orb", "fireball", "iron_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.12,
    gravityScale: 1.0,
    blocks: [
      ...buildWallStack(-178, 4, 36, 46, "stone"),
      ...buildTowerBay(-78, 3, 118, "red_brick", "metal", "glass", true),
      ...buildTowerBay(68, 3, 136, "stone", "metal", "crystal", true),
    ],
  },

  // ==================== KINGDOM 4: FROZEN KINGDOM (Levels 16-20) ====================
  {
    id: "fk-1",
    levelNumber: 16,
    kingdomId: "frozen_kingdom",
    stageInKingdom: 1,
    name: "Frostbite Gate",
    subtitle: "Glacial ice ramparts framing a spruce watchpost.",
    difficulty: "Standard",
    launcher: "catapult",
    projectiles: ["fireball", "fireball", "stone_ball", "iron_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: -0.08,
    gravityScale: 1.0,
    blocks: [
      ...buildTowerBay(-70, 2, 124, "ice", "ice", "glass", true),
      ...buildTowerBay(70, 2, 124, "ice", "stone", "wood", true),
    ],
  },
  {
    id: "fk-2",
    levelNumber: 17,
    kingdomId: "frozen_kingdom",
    stageInKingdom: 2,
    name: "Glacier Spire",
    subtitle: "Slick ice pillars supporting heavy granite lintels.",
    difficulty: "Veteran",
    launcher: "slingshot",
    projectiles: ["fireball", "iron_ball", "arcane_orb", "fireball", "stone_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: -0.1,
    gravityScale: 1.0,
    blocks: [
      ...buildWallStack(-145, 3, 36, 46, "ice"),
      ...buildTowerBay(-26, 3, 122, "ice", "stone", "crystal", true),
      ...buildTowerBay(110, 2, 110, "stone", "ice", "glass", true),
    ],
  },
  {
    id: "fk-3",
    levelNumber: 18,
    kingdomId: "frozen_kingdom",
    stageInKingdom: 3,
    name: "Aurora Sanctuary",
    subtitle: "Crystalline chambers encased behind frosted steel plates.",
    difficulty: "Veteran",
    launcher: "trebuchet",
    projectiles: ["fireball", "lightning_orb", "arcane_orb", "iron_ball", "fireball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: -0.11,
    gravityScale: 1.0,
    blocks: [
      ...buildTowerBay(-104, 2, 112, "metal", "ice", "ice", true),
      ...buildTowerBay(18, 3, 120, "ice", "crystal", "crystal", true),
      ...buildTowerBay(138, 2, 110, "stone", "ice", "glass", true),
    ],
  },
  {
    id: "fk-4",
    levelNumber: 19,
    kingdomId: "frozen_kingdom",
    stageInKingdom: 4,
    name: "Permafrost Redoubt",
    subtitle: "Layered winter bastion built to absorb heavy artillery.",
    difficulty: "Siege Master",
    launcher: "trebuchet",
    projectiles: ["fireball", "lightning_orb", "iron_ball", "arcane_orb", "fireball", "iron_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: -0.12,
    gravityScale: 1.0,
    blocks: [
      ...buildWallStack(-170, 4, 36, 46, "ice"),
      ...buildTowerBay(-64, 2, 130, "stone", "metal", "ice", false),
      ...buildTowerBay(78, 3, 128, "ice", "stone", "crystal", true),
      ...buildTowerBay(-64, 1, 100, "ice", "ice", "glass", true, 208),
    ],
  },
  {
    id: "fk-5",
    levelNumber: 20,
    kingdomId: "frozen_kingdom",
    stageInKingdom: 5,
    name: "Winterhold Palace",
    subtitle: "Grand frozen citadel shimmering beneath the northern lights.",
    difficulty: "Siege Master",
    launcher: "trebuchet",
    projectiles: ["fireball", "lightning_orb", "iron_ball", "arcane_orb", "fireball", "lightning_orb"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: -0.12,
    gravityScale: 1.0,
    blocks: [
      ...buildWallStack(-182, 4, 38, 46, "stone"),
      ...buildTowerBay(-78, 3, 124, "ice", "metal", "crystal", true),
      ...buildTowerBay(72, 3, 138, "stone", "metal", "crystal", true),
    ],
  },

  // ==================== KINGDOM 5: VOLCANIC KINGDOM (Levels 21-25) ====================
  {
    id: "vk-1",
    levelNumber: 21,
    kingdomId: "volcanic_kingdom",
    stageInKingdom: 1,
    name: "Cinder Watch",
    subtitle: "Forged iron rampart perched above lava channels.",
    difficulty: "Veteran",
    launcher: "catapult",
    projectiles: ["lightning_orb", "iron_ball", "ice_ball", "arcane_orb", "iron_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.06,
    gravityScale: 1.04,
    blocks: [
      ...buildTowerBay(-72, 2, 122, "stone", "metal", "red_brick", true),
      ...buildTowerBay(72, 2, 122, "metal", "stone", "crystal", true),
    ],
  },
  {
    id: "vk-2",
    levelNumber: 22,
    kingdomId: "volcanic_kingdom",
    stageInKingdom: 2,
    name: "Basalt Foundry",
    subtitle: "Armored smelter halls vulnerable to conductive lightning.",
    difficulty: "Siege Master",
    launcher: "slingshot",
    projectiles: ["lightning_orb", "lightning_orb", "iron_ball", "ice_ball", "arcane_orb"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.08,
    gravityScale: 1.04,
    blocks: [
      ...buildWallStack(-152, 4, 36, 46, "metal"),
      ...buildTowerBay(-36, 3, 120, "metal", "metal", "crystal", true),
      ...buildTowerBay(104, 2, 118, "stone", "red_brick", "glass", true),
    ],
  },
  {
    id: "vk-3",
    levelNumber: 23,
    kingdomId: "volcanic_kingdom",
    stageInKingdom: 3,
    name: "Caldera Spire",
    subtitle: "Tall volcanic stone towers locked together by iron trusses.",
    difficulty: "Siege Master",
    launcher: "trebuchet",
    projectiles: ["ice_ball", "lightning_orb", "iron_ball", "arcane_orb", "iron_ball", "lightning_orb"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.1,
    gravityScale: 1.05,
    blocks: [
      ...buildTowerBay(-106, 2, 114, "stone", "metal", "red_brick", true),
      ...buildTowerBay(18, 3, 124, "metal", "stone", "crystal", true),
      ...buildTowerBay(140, 2, 112, "stone", "metal", "red_brick", true),
    ],
  },
  {
    id: "vk-4",
    levelNumber: 24,
    kingdomId: "volcanic_kingdom",
    stageInKingdom: 4,
    name: "Obsidian Crucible",
    subtitle: "Reinforced fortress shielding twin arcane energy cores.",
    difficulty: "Siege Master",
    launcher: "trebuchet",
    projectiles: ["lightning_orb", "arcane_orb", "iron_ball", "ice_ball", "lightning_orb", "iron_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.09,
    gravityScale: 1.06,
    blocks: [
      ...buildWallStack(-176, 4, 38, 48, "metal"),
      ...buildTowerBay(-66, 3, 124, "stone", "metal", "crystal", true),
      ...buildTowerBay(78, 3, 130, "metal", "stone", "crystal", true),
    ],
  },
  {
    id: "vk-5",
    levelNumber: 25,
    kingdomId: "volcanic_kingdom",
    stageInKingdom: 5,
    name: "Dreadforge Keep",
    subtitle: "The volcanic overlord's heavily plated iron fortress.",
    difficulty: "Legendary",
    launcher: "trebuchet",
    projectiles: ["lightning_orb", "iron_ball", "ice_ball", "arcane_orb", "lightning_orb", "iron_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.12,
    gravityScale: 1.08,
    blocks: [
      ...buildWallStack(-184, 4, 38, 48, "metal"),
      ...buildTowerBay(-78, 3, 126, "metal", "stone", "crystal", true),
      ...buildTowerBay(74, 3, 138, "metal", "metal", "crystal", true),
    ],
  },

  // ==================== KINGDOM 6: ROYAL KINGDOM (Levels 26-30) ====================
  {
    id: "rk-1",
    levelNumber: 26,
    kingdomId: "royal_kingdom",
    stageInKingdom: 1,
    name: "Viaduct Gate",
    subtitle: "Sunlit limestone arches guarding the royal highway.",
    difficulty: "Siege Master",
    launcher: "catapult",
    projectiles: ["iron_ball", "fireball", "arcane_orb", "lightning_orb", "iron_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.04,
    gravityScale: 1.0,
    blocks: [
      ...buildTowerBay(-82, 2, 126, "stone", "stone", "glass", true),
      ...buildTowerBay(74, 3, 128, "stone", "metal", "crystal", true),
    ],
  },
  {
    id: "rk-2",
    levelNumber: 27,
    kingdomId: "royal_kingdom",
    stageInKingdom: 2,
    name: "Gilded Gallery",
    subtitle: "Three-wing royal palace combining stained glass, marble, and steel.",
    difficulty: "Siege Master",
    launcher: "slingshot",
    projectiles: ["arcane_orb", "lightning_orb", "iron_ball", "fireball", "ice_ball", "iron_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.05,
    gravityScale: 1.0,
    blocks: [
      ...buildTowerBay(-114, 2, 112, "stone", "wood", "glass", true),
      ...buildTowerBay(12, 3, 124, "stone", "metal", "crystal", true),
      ...buildTowerBay(138, 2, 112, "red_brick", "stone", "glass", true),
    ],
  },
  {
    id: "rk-3",
    levelNumber: 28,
    kingdomId: "royal_kingdom",
    stageInKingdom: 3,
    name: "Crown Armory",
    subtitle: "Layered curtain wall defending an imperial crystal treasury.",
    difficulty: "Legendary",
    launcher: "trebuchet",
    projectiles: ["lightning_orb", "iron_ball", "ice_ball", "arcane_orb", "fireball", "iron_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.06,
    gravityScale: 1.0,
    blocks: [
      ...buildWallStack(-178, 4, 38, 48, "stone"),
      ...buildTowerBay(-72, 3, 124, "metal", "stone", "red_brick", true),
      ...buildTowerBay(76, 3, 134, "stone", "metal", "crystal", true),
    ],
  },
  {
    id: "rk-4",
    levelNumber: 29,
    kingdomId: "royal_kingdom",
    stageInKingdom: 4,
    name: "Sovereign Bastion",
    subtitle: "Monumental twin keeps braced with steel beams and crystal cores.",
    difficulty: "Legendary",
    launcher: "trebuchet",
    projectiles: ["lightning_orb", "arcane_orb", "iron_ball", "ice_ball", "fireball", "lightning_orb"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.08,
    gravityScale: 1.02,
    blocks: [
      ...buildWallStack(-184, 4, 38, 48, "metal"),
      ...buildTowerBay(-78, 3, 128, "stone", "metal", "crystal", true),
      ...buildTowerBay(76, 3, 136, "metal", "stone", "crystal", true),
    ],
  },
  {
    id: "rk-5",
    levelNumber: 30,
    kingdomId: "royal_kingdom",
    stageInKingdom: 5,
    name: "The Imperial Citadel",
    subtitle: "Final siege of the Grand Royal Fortress — master every element.",
    difficulty: "Legendary",
    launcher: "trebuchet",
    projectiles: ["lightning_orb", "iron_ball", "fireball", "ice_ball", "arcane_orb", "lightning_orb", "iron_ball"],
    targetDestructionPct: 60,
    twoStarPct: 80,
    threeStarPct: 95,
    wind: 0.08,
    gravityScale: 1.02,
    blocks: [
      ...buildWallStack(-196, 4, 38, 48, "metal"),
      ...buildTowerBay(-94, 3, 118, "stone", "metal", "crystal", true),
      ...buildTowerBay(34, 3, 124, "metal", "stone", "crystal", true),
      ...buildTowerBay(158, 2, 106, "stone", "red_brick", "glass", true),
    ],
  },
];

export function getLevelById(id: string): CampaignLevel | undefined {
  return CAMPAIGN_LEVELS.find((l) => l.id === id);
}

export function getLevelsForKingdom(kingdomId: KingdomId): CampaignLevel[] {
  return CAMPAIGN_LEVELS.filter((l) => l.kingdomId === kingdomId);
}

export function getNextLevel(currentId: string): CampaignLevel | undefined {
  const idx = CAMPAIGN_LEVELS.findIndex((l) => l.id === currentId);
  if (idx < 0 || idx + 1 >= CAMPAIGN_LEVELS.length) return undefined;
  return CAMPAIGN_LEVELS[idx + 1];
}
