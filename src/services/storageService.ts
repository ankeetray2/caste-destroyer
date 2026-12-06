import { KingdomId } from "../data/siegeData";
import { PasswordVerifier } from "./cryptoService";

export const STORAGE_KEY = "castle_destroyer_siege_chronicles_v2";
export const SCHEMA_VERSION = 2;

export type AvatarId = "knight_gold" | "warden_iron" | "mage_sapphire" | "ranger_emerald" | "paladin_crimson" | "lord_obsidian";

export interface PlayerSettings {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  musicMuted: boolean;
  sfxMuted: boolean;
  graphicsQuality: "low" | "medium" | "high";
  particleQuality: "low" | "medium" | "high";
  screenShake: boolean;
  reducedMotion: boolean;
  showTrajectory: boolean;
}

export interface GameplayAttempt {
  id: string;
  levelId: string;
  levelNumber: number;
  kingdomId: KingdomId;
  timestamp: number;
  won: boolean;
  score: number;
  stars: number;
  destructionPct: number;
  projectilesUsed: number;
  projectilesTotal: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  iconKey: "trophy" | "flame" | "star" | "crown" | "target" | "zap" | "shield";
}

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  { id: "first_victory", title: "First Victory", description: "Demolish your first medieval fortress.", iconKey: "trophy" },
  { id: "perfect_destruction", title: "Perfect Destruction", description: "Achieve 98% or greater fortress destruction in any level.", iconKey: "flame" },
  { id: "three_star_master", title: "Three-Star Master", description: "Earn 3 stars on at least 5 distinct levels.", iconKey: "star" },
  { id: "kingdom_conqueror", title: "Kingdom Conqueror", description: "Complete all 5 fortresses in any kingdom.", iconKey: "crown" },
  { id: "precision_player", title: "Precision Player", description: "Win a level using only 1 projectile.", iconKey: "target" },
  { id: "chain_reaction", title: "Chain Reaction", description: "Shatter 6 or more blocks from a single launch.", iconKey: "zap" },
  { id: "castle_champion", title: "Castle Champion", description: "Accumulate 25,000 total siege score.", iconKey: "shield" },
];

export interface PlayerProgress {
  unlockedKingdoms: KingdomId[];
  unlockedLevels: string[]; // level ids e.g. "gv-1"
  completedLevels: string[];
  bestScores: Record<string, number>;
  earnedStars: Record<string, number>;
  history: GameplayAttempt[];
  achievements: string[]; // achievement ids
  totalProjectilesLaunched: number;
  maxChainReaction: number;
}

export interface PlayerAccount {
  id: string;
  username: string;
  email: string;
  avatarId: AvatarId;
  isGuest: boolean;
  createdAt: number;
  verifier?: PasswordVerifier; // absent for guest
  progress: PlayerProgress;
  settings: PlayerSettings;
}

export interface StoragePayload {
  schemaVersion: number;
  activeAccountId: string | null;
  rememberSession: boolean;
  accounts: Record<string, PlayerAccount>;
}

export const DEFAULT_SETTINGS: PlayerSettings = {
  musicVolume: 0.45,
  sfxVolume: 0.75,
  musicMuted: false,
  sfxMuted: false,
  graphicsQuality: "high",
  particleQuality: "high",
  screenShake: true,
  reducedMotion: false,
  showTrajectory: true,
};

export function createInitialProgress(): PlayerProgress {
  return {
    unlockedKingdoms: ["green_valley"],
    unlockedLevels: ["gv-1"],
    completedLevels: [],
    bestScores: {},
    earnedStars: {},
    history: [],
    achievements: [],
    totalProjectilesLaunched: 0,
    maxChainReaction: 0,
  };
}

export function createEmptyPayload(): StoragePayload {
  return {
    schemaVersion: SCHEMA_VERSION,
    activeAccountId: null,
    rememberSession: true,
    accounts: {},
  };
}

export function loadStorage(): StoragePayload {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyPayload();
    const parsed = JSON.parse(raw) as Partial<StoragePayload>;
    if (!parsed || typeof parsed !== "object" || parsed.schemaVersion !== SCHEMA_VERSION || !parsed.accounts) {
      return createEmptyPayload();
    }
    // Validate & repair individual accounts gracefully
    const safeAccounts: Record<string, PlayerAccount> = {};
    for (const [id, acc] of Object.entries(parsed.accounts)) {
      if (!acc || typeof acc.username !== "string") continue;
      safeAccounts[id] = {
        ...acc,
        id,
        avatarId: acc.avatarId || "knight_gold",
        progress: {
          ...createInitialProgress(),
          ...(acc.progress || {}),
        },
        settings: {
          ...DEFAULT_SETTINGS,
          ...(acc.settings || {}),
        },
      };
    }

    const activeId =
      parsed.activeAccountId && safeAccounts[parsed.activeAccountId] ? parsed.activeAccountId : null;

    return {
      schemaVersion: SCHEMA_VERSION,
      activeAccountId: activeId,
      rememberSession: parsed.rememberSession ?? true,
      accounts: safeAccounts,
    };
  } catch {
    // Graceful recovery from corrupted storage
    return createEmptyPayload();
  }
}

export function saveStorage(payload: StoragePayload): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function exportAccountProgress(account: PlayerAccount): string {
  const bundle = {
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    game: "Castle Destroyer: The Siege Chronicles",
    username: account.username,
    avatarId: account.avatarId,
    progress: account.progress,
    settings: account.settings,
  };
  return JSON.stringify(bundle, null, 2);
}

export function validateImportedProgress(jsonText: string): {
  valid: boolean;
  error?: string;
  progress?: PlayerProgress;
  settings?: PlayerSettings;
} {
  try {
    const parsed = JSON.parse(jsonText) as {
      schemaVersion?: number;
      progress?: Partial<PlayerProgress>;
      settings?: Partial<PlayerSettings>;
    };
    if (!parsed || typeof parsed !== "object") {
      return { valid: false, error: "File does not contain a valid JSON object." };
    }
    if (parsed.schemaVersion !== SCHEMA_VERSION) {
      return { valid: false, error: `Unsupported save schema version (expected v${SCHEMA_VERSION}).` };
    }
    if (!parsed.progress || !Array.isArray(parsed.progress.unlockedLevels)) {
      return { valid: false, error: "Save file is missing valid level progression arrays." };
    }

    const mergedProgress: PlayerProgress = {
      ...createInitialProgress(),
      ...parsed.progress,
      unlockedKingdoms:
        Array.isArray(parsed.progress.unlockedKingdoms) && parsed.progress.unlockedKingdoms.length > 0
          ? parsed.progress.unlockedKingdoms
          : ["green_valley"],
      unlockedLevels:
        parsed.progress.unlockedLevels.length > 0 ? parsed.progress.unlockedLevels : ["gv-1"],
      completedLevels: Array.isArray(parsed.progress.completedLevels) ? parsed.progress.completedLevels : [],
      bestScores: parsed.progress.bestScores && typeof parsed.progress.bestScores === "object" ? parsed.progress.bestScores : {},
      earnedStars: parsed.progress.earnedStars && typeof parsed.progress.earnedStars === "object" ? parsed.progress.earnedStars : {},
      history: Array.isArray(parsed.progress.history) ? parsed.progress.history.slice(0, 100) : [],
      achievements: Array.isArray(parsed.progress.achievements) ? parsed.progress.achievements : [],
      totalProjectilesLaunched: Number(parsed.progress.totalProjectilesLaunched) || 0,
      maxChainReaction: Number(parsed.progress.maxChainReaction) || 0,
    };

    const mergedSettings: PlayerSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings || {}),
    };

    return { valid: true, progress: mergedProgress, settings: mergedSettings };
  } catch {
    return { valid: false, error: "Invalid JSON syntax. Please choose a valid Castle Destroyer export file." };
  }
}

export function computePlayerRank(totalScore: number, totalStars: number): string {
  if (totalStars >= 65 || totalScore >= 75000) return "Grand Sovereign";
  if (totalStars >= 40 || totalScore >= 45000) return "Siege Warlord";
  if (totalStars >= 20 || totalScore >= 20000) return "Siege Master";
  if (totalStars >= 6 || totalScore >= 6000) return "Royal Knight";
  return "Squire Engineer";
}
