import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Lock, Star } from "lucide-react";
import { getLevelsForKingdom } from "../data/levels";
import { KINGDOM_ENVIRONMENTS } from "../data/siegeData";
import { useGameStore } from "../stores/useGameStore";

export const KingdomsPage: React.FC = () => {
  const { activeAccount } = useGameStore();
  const unlockedKingdoms = activeAccount?.progress.unlockedKingdoms || ["green_valley"];
  const earnedStars = activeAccount?.progress.earnedStars || {};
  const completedLevels = activeAccount?.progress.completedLevels || [];

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-10">
      <div className="border-b border-[#D4AF37]/20 pb-6">
        <p className="text-xs font-medium text-[#D4AF37]">
          Siege Campaign · 6 Kingdoms · 30 Modular Fortresses
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#E8DCC4]">
          Select Kingdom
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#9A968E]">
          Conquer all five fortresses in a kingdom to unlock the next realm. Every completed
          fortress remains replayable to chase 3-star perfection.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {KINGDOM_ENVIRONMENTS.map((kingdom, idx) => {
          const levels = getLevelsForKingdom(kingdom.id);
          const isUnlocked = unlockedKingdoms.includes(kingdom.id);
          const starsInKingdom = levels.reduce((s, l) => s + (earnedStars[l.id] || 0), 0);
          const doneCount = levels.filter((l) => completedLevels.includes(l.id)).length;

          return (
            <div
              key={kingdom.id}
              className={`overflow-hidden rounded-xl border bg-[#121923] transition-colors ${
                isUnlocked
                  ? "border-white/15 hover:border-[#D4AF37]/60"
                  : "border-white/5 opacity-75"
              }`}
            >
              <div className="relative aspect-video overflow-hidden">
                <img
                  src={kingdom.imageUrl}
                  alt={kingdom.name}
                  referrerPolicy="no-referrer"
                  className={`h-full w-full object-cover ${isUnlocked ? "" : "grayscale-[65%]"}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F14] via-[#0B0F14]/20 to-transparent" />
                {!isUnlocked && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#0B0F14]/55">
                    <div className="flex items-center gap-2 rounded-md border border-white/15 bg-[#0B0F14]/90 px-3.5 py-2 text-xs font-medium text-[#E8DCC4]">
                      <Lock className="h-3.5 w-3.5 text-[#D4AF37]" />
                      Complete Kingdom {idx} to Unlock
                    </div>
                  </div>
                )}
                <div className="absolute right-4 bottom-3 left-4 flex items-end justify-between">
                  <div>
                    <p className="text-[11px] font-medium text-[#D4AF37]">
                      Kingdom {idx + 1} · {kingdom.subtitle}
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#E8DCC4]">
                      {kingdom.name}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1 font-mono text-xs text-[#D4AF37] tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-[#D4AF37]" />
                    {starsInKingdom}/15
                  </div>
                </div>
              </div>

              <div className="p-5">
                <p className="text-xs leading-relaxed text-[#B8B0A0]">{kingdom.atmosphere}</p>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
                  <span className="text-[#9A968E] tabular-nums">
                    {doneCount}/5 Fortresses Conquered
                  </span>
                  {isUnlocked ? (
                    <Link
                      to={`/kingdoms/${kingdom.id}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#D4AF37] hover:underline"
                    >
                      Enter Kingdom
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <span className="text-[#6F7885]">Locked</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
