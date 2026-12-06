import { create } from "zustand";
import { CAMPAIGN_LEVELS, getLevelById, getLevelsForKingdom, getNextLevel } from "../data/levels";
import { KingdomId } from "../data/siegeData";
import { createPasswordVerifier, verifyPassword } from "../services/cryptoService";
import {
  ACHIEVEMENT_DEFS,
  AvatarId,
  DEFAULT_SETTINGS,
  GameplayAttempt,
  PlayerAccount,
  PlayerSettings,
  StoragePayload,
  createInitialProgress,
  exportAccountProgress,
  loadStorage,
  saveStorage,
  validateImportedProgress,
} from "../services/storageService";

export interface RecordResultInput {
  levelId: string;
  won: boolean;
  score: number;
  stars: number;
  destructionPct: number;
  projectilesUsed: number;
  projectilesTotal: number;
  maxSingleShotBreaks: number;
}

export interface RecordResultOutput {
  newlyUnlockedAchievements: string[];
  isNewBest: boolean;
  previousBest: number;
  unlockedNextLevelId?: string;
  unlockedNextKingdomId?: KingdomId;
}

interface GameStoreState {
  storage: StoragePayload;
  activeAccount: PlayerAccount | null;
  notification: { type: "success" | "error" | "info"; text: string } | null;

  clearNotification: () => void;
  setNotification: (type: "success" | "error" | "info", text: string) => void;

  registerAccount: (input: {
    username: string;
    email: string;
    password: string;
    avatarId: AvatarId;
    transferGuestProgress?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;

  loginAccount: (input: {
    identifier: string;
    password: string;
    rememberMe: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;

  loginAsGuest: () => void;
  logout: () => void;

  resetLocalPassword: (input: {
    identifier: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string }>;

  recordLevelAttempt: (input: RecordResultInput) => RecordResultOutput;
  updateSettings: (patch: Partial<PlayerSettings>) => void;
  resetActiveProgress: () => void;
  exportActiveProgress: () => string | null;
  importActiveProgress: (jsonText: string) => { ok: boolean; error?: string };

  getLocalLeaderboard: () => Array<{
    accountId: string;
    username: string;
    avatarId: AvatarId;
    isGuest: boolean;
    totalScore: number;
    totalStars: number;
    completedLevels: number;
  }>;
}

function hydrateInitial(): { storage: StoragePayload; activeAccount: PlayerAccount | null } {
  const storage = loadStorage();
  const activeAccount =
    storage.activeAccountId && storage.accounts[storage.activeAccountId]
      ? storage.accounts[storage.activeAccountId]
      : null;
  return { storage, activeAccount };
}

const initial = hydrateInitial();

export const useGameStore = create<GameStoreState>((set, get) => ({
  storage: initial.storage,
  activeAccount: initial.activeAccount,
  notification: null,

  clearNotification: () => set({ notification: null }),
  setNotification: (type, text) => set({ notification: { type, text } }),

  registerAccount: async ({ username, email, password, avatarId, transferGuestProgress }) => {
    const cleanUser = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanUser.length < 3 || cleanUser.length > 24) {
      return { ok: false, error: "Username must be between 3 and 24 characters." };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: "Please enter a valid email address." };
    }
    if (password.length < 6) {
      return { ok: false, error: "Password must be at least 6 characters long." };
    }

    const { storage, activeAccount } = get();
    const duplicate = Object.values(storage.accounts).find(
      (a) =>
        !a.isGuest &&
        (a.username.toLowerCase() === cleanUser.toLowerCase() || a.email.toLowerCase() === cleanEmail),
    );
    if (duplicate) {
      return {
        ok: false,
        error: "An account with this username or email already exists in this browser.",
      };
    }

    const verifier = await createPasswordVerifier(password);
    const id = `acc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const inheritedProgress =
      transferGuestProgress && activeAccount?.isGuest
        ? structuredClone(activeAccount.progress)
        : createInitialProgress();
    const inheritedSettings =
      transferGuestProgress && activeAccount?.isGuest
        ? { ...activeAccount.settings }
        : { ...DEFAULT_SETTINGS };

    const newAccount: PlayerAccount = {
      id,
      username: cleanUser,
      email: cleanEmail,
      avatarId,
      isGuest: false,
      createdAt: Date.now(),
      verifier,
      progress: inheritedProgress,
      settings: inheritedSettings,
    };

    const nextStorage: StoragePayload = {
      ...storage,
      activeAccountId: id,
      rememberSession: true,
      accounts: {
        ...storage.accounts,
        [id]: newAccount,
      },
    };
    saveStorage(nextStorage);
    set({
      storage: nextStorage,
      activeAccount: newAccount,
      notification: {
        type: "success",
        text: transferGuestProgress
          ? `Account created for ${cleanUser} with guest progress transferred.`
          : `Welcome to the Siege Chronicles, ${cleanUser}.`,
      },
    });
    return { ok: true };
  },

  loginAccount: async ({ identifier, password, rememberMe }) => {
    const cleanId = identifier.trim().toLowerCase();
    const { storage } = get();
    const found = Object.values(storage.accounts).find(
      (a) =>
        !a.isGuest &&
        (a.username.toLowerCase() === cleanId || a.email.toLowerCase() === cleanId),
    );
    if (!found || !found.verifier) {
      return { ok: false, error: "No local account matches that username or email." };
    }

    const valid = await verifyPassword(password, found.verifier);
    if (!valid) {
      return { ok: false, error: "Incorrect password. Please try again or use Local Reset." };
    }

    const nextStorage: StoragePayload = {
      ...storage,
      activeAccountId: found.id,
      rememberSession: rememberMe,
    };
    saveStorage(nextStorage);
    set({
      storage: nextStorage,
      activeAccount: found,
      notification: { type: "success", text: `Signed in as ${found.username}.` },
    });
    return { ok: true };
  },

  loginAsGuest: () => {
    const { storage } = get();
    let guest = Object.values(storage.accounts).find((a) => a.isGuest);
    if (!guest) {
      guest = {
        id: "guest_local",
        username: "Guest Commander",
        email: "guest@local.browser",
        avatarId: "knight_gold",
        isGuest: true,
        createdAt: Date.now(),
        progress: createInitialProgress(),
        settings: { ...DEFAULT_SETTINGS },
      };
    }

    const nextStorage: StoragePayload = {
      ...storage,
      activeAccountId: guest.id,
      rememberSession: true,
      accounts: {
        ...storage.accounts,
        [guest.id]: guest,
      },
    };
    saveStorage(nextStorage);
    set({
      storage: nextStorage,
      activeAccount: guest,
      notification: { type: "info", text: "Playing in Guest Mode. Progress saves locally in this browser." },
    });
  },

  logout: () => {
    const { storage } = get();
    // Logging out NEVER deletes saved account progress
    const nextStorage: StoragePayload = {
      ...storage,
      activeAccountId: null,
    };
    saveStorage(nextStorage);
    set({
      storage: nextStorage,
      activeAccount: null,
      notification: { type: "info", text: "Signed out. Your saved campaign progress remains safe on this device." },
    });
  },

  resetLocalPassword: async ({ identifier, newPassword }) => {
    const cleanId = identifier.trim().toLowerCase();
    if (newPassword.length < 6) {
      return { ok: false, error: "New password must be at least 6 characters." };
    }
    const { storage } = get();
    const found = Object.values(storage.accounts).find(
      (a) =>
        !a.isGuest &&
        (a.username.toLowerCase() === cleanId || a.email.toLowerCase() === cleanId),
    );
    if (!found) {
      return { ok: false, error: "No local account found with that username or email." };
    }
    const verifier = await createPasswordVerifier(newPassword);
    const updated: PlayerAccount = { ...found, verifier };
    const nextStorage: StoragePayload = {
      ...storage,
      accounts: { ...storage.accounts, [found.id]: updated },
    };
    saveStorage(nextStorage);
    set({
      storage: nextStorage,
      activeAccount: storage.activeAccountId === found.id ? updated : get().activeAccount,
      notification: { type: "success", text: `Local password updated for ${found.username}.` },
    });
    return { ok: true };
  },

  recordLevelAttempt: (input) => {
    const state = get();
    let account = state.activeAccount;
    if (!account) {
      // Auto-initialize guest if user jumped straight into a level
      get().loginAsGuest();
      account = get().activeAccount!;
    }

    const level = getLevelById(input.levelId);
    const prevProgress = account.progress;
    const prevBest = prevProgress.bestScores[input.levelId] ?? 0;
    const prevStars = prevProgress.earnedStars[input.levelId] ?? 0;

    const attempt: GameplayAttempt = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      levelId: input.levelId,
      levelNumber: level?.levelNumber ?? 1,
      kingdomId: level?.kingdomId ?? "green_valley",
      timestamp: Date.now(),
      won: input.won,
      score: input.score,
      stars: input.won ? input.stars : 0,
      destructionPct: input.destructionPct,
      projectilesUsed: input.projectilesUsed,
      projectilesTotal: input.projectilesTotal,
    };

    const unlockedLevels = new Set(prevProgress.unlockedLevels);
    const unlockedKingdoms = new Set<KingdomId>(prevProgress.unlockedKingdoms);
    const completedLevels = new Set(prevProgress.completedLevels);
    const bestScores = { ...prevProgress.bestScores };
    const earnedStars = { ...prevProgress.earnedStars };

    let unlockedNextLevelId: string | undefined;
    let unlockedNextKingdomId: KingdomId | undefined;
    const isNewBest = input.won && input.score > prevBest;

    if (input.won) {
      completedLevels.add(input.levelId);
      if (input.score > prevBest) {
        bestScores[input.levelId] = input.score;
      }
      if (input.stars > prevStars) {
        earnedStars[input.levelId] = input.stars;
      }

      const nextLvl = getNextLevel(input.levelId);
      if (nextLvl) {
        if (!unlockedLevels.has(nextLvl.id)) {
          unlockedLevels.add(nextLvl.id);
          unlockedNextLevelId = nextLvl.id;
        }
        if (!unlockedKingdoms.has(nextLvl.kingdomId)) {
          unlockedKingdoms.add(nextLvl.kingdomId);
          unlockedNextKingdomId = nextLvl.kingdomId;
        }
      }
    }

    const maxChainReaction = Math.max(prevProgress.maxChainReaction, input.maxSingleShotBreaks);
    const totalScoreAfter = Object.values(bestScores).reduce((sum, s) => sum + s, 0);
    const threeStarCount = Object.values(earnedStars).filter((s) => s >= 3).length;

    // Evaluate real event-driven achievements
    const existingAch = new Set(prevProgress.achievements);
    const newlyUnlockedAchievements: string[] = [];
    const tryUnlock = (achId: string, cond: boolean) => {
      if (cond && !existingAch.has(achId)) {
        existingAch.add(achId);
        newlyUnlockedAchievements.push(achId);
      }
    };

    tryUnlock("first_victory", input.won && completedLevels.size >= 1);
    tryUnlock("perfect_destruction", input.won && input.destructionPct >= 98);
    tryUnlock("three_star_master", threeStarCount >= 5);
    tryUnlock("precision_player", input.won && input.projectilesUsed <= 1);
    tryUnlock("chain_reaction", input.maxSingleShotBreaks >= 6);
    tryUnlock("castle_champion", totalScoreAfter >= 25_000);

    // Check if any kingdom has all 5 levels completed
    if (level) {
      const kLevels = getLevelsForKingdom(level.kingdomId);
      const allDone = kLevels.every((kl) => completedLevels.has(kl.id));
      tryUnlock("kingdom_conqueror", allDone);
    }

    const nextProgress = {
      unlockedKingdoms: Array.from(unlockedKingdoms),
      unlockedLevels: Array.from(unlockedLevels),
      completedLevels: Array.from(completedLevels),
      bestScores,
      earnedStars,
      history: [attempt, ...prevProgress.history].slice(0, 60),
      achievements: Array.from(existingAch),
      totalProjectilesLaunched: prevProgress.totalProjectilesLaunched + input.projectilesUsed,
      maxChainReaction,
    };

    const updatedAccount: PlayerAccount = {
      ...account,
      progress: nextProgress,
    };

    const nextStorage: StoragePayload = {
      ...get().storage,
      accounts: {
        ...get().storage.accounts,
        [updatedAccount.id]: updatedAccount,
      },
    };
    saveStorage(nextStorage);
    set({ storage: nextStorage, activeAccount: updatedAccount });

    return {
      newlyUnlockedAchievements,
      isNewBest,
      previousBest: prevBest,
      unlockedNextLevelId,
      unlockedNextKingdomId,
    };
  },

  updateSettings: (patch) => {
    const { activeAccount, storage } = get();
    if (!activeAccount) return;
    const updated: PlayerAccount = {
      ...activeAccount,
      settings: { ...activeAccount.settings, ...patch },
    };
    const nextStorage: StoragePayload = {
      ...storage,
      accounts: { ...storage.accounts, [updated.id]: updated },
    };
    saveStorage(nextStorage);
    set({ storage: nextStorage, activeAccount: updated });
  },

  resetActiveProgress: () => {
    const { activeAccount, storage } = get();
    if (!activeAccount) return;
    const updated: PlayerAccount = {
      ...activeAccount,
      progress: createInitialProgress(),
    };
    const nextStorage: StoragePayload = {
      ...storage,
      accounts: { ...storage.accounts, [updated.id]: updated },
    };
    saveStorage(nextStorage);
    set({
      storage: nextStorage,
      activeAccount: updated,
      notification: { type: "info", text: "Campaign progress has been reset to Level 1." },
    });
  },

  exportActiveProgress: () => {
    const { activeAccount } = get();
    if (!activeAccount) return null;
    return exportAccountProgress(activeAccount);
  },

  importActiveProgress: (jsonText) => {
    const { activeAccount, storage } = get();
    if (!activeAccount) {
      return { ok: false, error: "Sign in or start Guest Mode before importing progress." };
    }
    const result = validateImportedProgress(jsonText);
    if (!result.valid || !result.progress) {
      return { ok: false, error: result.error || "Invalid save file." };
    }
    const updated: PlayerAccount = {
      ...activeAccount,
      progress: result.progress,
      settings: result.settings || activeAccount.settings,
    };
    const nextStorage: StoragePayload = {
      ...storage,
      accounts: { ...storage.accounts, [updated.id]: updated },
    };
    saveStorage(nextStorage);
    set({
      storage: nextStorage,
      activeAccount: updated,
      notification: { type: "success", text: "Campaign progress imported successfully." },
    });
    return { ok: true };
  },

  getLocalLeaderboard: () => {
    const { storage } = get();
    return Object.values(storage.accounts)
      .map((acc) => {
        const totalScore = Object.values(acc.progress.bestScores).reduce((s, v) => s + v, 0);
        const totalStars = Object.values(acc.progress.earnedStars).reduce((s, v) => s + v, 0);
        return {
          accountId: acc.id,
          username: acc.username,
          avatarId: acc.avatarId,
          isGuest: acc.isGuest,
          totalScore,
          totalStars,
          completedLevels: acc.progress.completedLevels.length,
        };
      })
      .sort((a, b) => b.totalScore - a.totalScore || b.totalStars - a.totalStars);
  },
}));

export { ACHIEVEMENT_DEFS, CAMPAIGN_LEVELS };
