import React from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Crosshair, Lock, Star } from "lucide-react";
import { getLevelsForKingdom } from "../data/levels";
import { KINGDOM_ENVIRONMENTS, KingdomId } from "../data/siegeData";
import { useGameStore } from "../stores/useGameStore";

export const LevelSelectPage: React.FC = () => {
  const { kingdomId = "green_valley" } = useParams();
  const env =
    KINGDOM_ENVIRONMENTS.find((k) => k.id === (kingdomId as KingdomId)) || KINGDOM_ENVIRONMENTS[0];
  const levels = getLevelsForKingdom(env.id);
  const { activeAccount } = useGameStore();

  const unlockedLevels = activeAccount?.progress.unlockedLevels || ["gv-1"];
  const completedLevels = activeAccount?.progress.completedLevels || [];
  const bestScores = activeAccount?.progress.bestScores || {};
  const earnedStars = activeAccount?.progress.earnedStars || {};

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-10">
      <Link
        to="/kingdoms"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A968E] hover:text-[#D4AF37]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All Kingdoms
      </Link>

      {/* Kingdom Banner Header */}
      <div className="relative mt-4 overflow-hidden rounded-2xl border border-[#D4AF37]/30">
        <img
          src={env.imageUrl}
          alt={env.name}
          referrerPolicy="no-referrer"
          className="h-52 w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F14] via-[#0B0F14]/75 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center p-8">
          <p className="text-xs font-medium text-[#D4AF37]">{env.subtitle}</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#E8DCC4]">{env.name}</h1>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-[#CFC7B6]">{env.atmosphere}</p>
        </div>
      </div>

      {/* 5 Playable Levels Grid */}
      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {levels.map((lvl) => {
          const isUnlocked = unlockedLevels.includes(lvl.id);
          const isCompleted = completedLevels.includes(lvl.id);
          const stars = earnedStars[lvl.id] || 0;
          const best = bestScores[lvl.id] || 0;

          return (
            <div
              key={lvl.id}
              className={`flex flex-col justify-between rounded-xl border p-6 transition-colors ${
                isUnlocked
                  ? "border-white/15 bg-[#121923] hover:border-[#D4AF37]/60"
                  : "border-white/5 bg-[#0E131B] opacity-70"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-[#D4AF37] tabular-nums">
                    Level {lvl.levelNumber} · Stage {lvl.stageInKingdom}/5
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`h-4 w-4 ${
                          s <= stars ? "fill-[#D4AF37] text-[#D4AF37]" : "text-[#354252]"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <h2 className="mt-2 font-display text-xl font-bold text-[#E8DCC4]">{lvl.name}</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#9A968E]">{lvl.subtitle}</p>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg border border-white/5 bg-[#0B0F14] p-3 text-xs tabular-nums">
                  <div>
                    <span className="text-[#9A968E]">Difficulty:</span>{" "}
                    <span className="text-[#E8DCC4]">{lvl.difficulty}</span>
                  </div>
                  <div>
                    <span className="text-[#9A968E]">Target:</span>{" "}
                    <span className="text-[#D4AF37]">{lvl.targetDestructionPct}%</span>
                  </div>
                  <div>
                    <span className="text-[#9A968E]">Launcher:</span>{" "}
                    <span className="capitalize text-[#E8DCC4]">{lvl.launcher}</span>
                  </div>
                  <div>
                    <span className="text-[#9A968E]">Ammo:</span>{" "}
                    <span className="text-[#E8DCC4]">{lvl.projectiles.length} shots</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                <div className="text-xs tabular-nums">
                  <span className="text-[#9A968E]">Best Score: </span>
                  <span className="font-mono font-semibold text-[#E8DCC4]">
                    {best > 0 ? best.toLocaleString() : "—"}
                  </span>
                </div>

                {isUnlocked ? (
                  <Link
                    to={`/play/${lvl.id}`}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B0F14] hover:bg-[#E4C24F]"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    {isCompleted ? "Replay" : "Assault"}
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#6F7885]">
                    <Lock className="h-3.5 w-3.5" />
                    Locked
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
