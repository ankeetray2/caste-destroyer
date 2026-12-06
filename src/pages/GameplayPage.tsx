import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronRight,
  Crosshair,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import { getLevelById, getNextLevel } from "../data/levels";
import { KINGDOM_ENVIRONMENTS, PROJECTILE_SPECS, ProjectileId } from "../data/siegeData";
import { ARENA_HEIGHT, ARENA_WIDTH, SiegePhysicsEngine } from "../physics/siegeEngine";
import { ACHIEVEMENT_DEFS } from "../services/storageService";
import { RecordResultOutput, useGameStore } from "../stores/useGameStore";
import { siegeAudio } from "../three/siegeAudio";

interface ResultSummary {
  won: boolean;
  score: number;
  stars: number;
  destructionPct: number;
  projectilesUsed: number;
  maxSingleShotBreaks: number;
  storeResult: RecordResultOutput;
}

export const GameplayPage: React.FC = () => {
  const { levelId = "gv-1" } = useParams();
  const navigate = useNavigate();
  const level = getLevelById(levelId);
  const nextLevel = level ? getNextLevel(level.id) : undefined;
  const { activeAccount, recordLevelAttempt, updateSettings } = useGameStore();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SiegePhysicsEngine | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const [angleDeg, setAngleDeg] = useState(42);
  const [powerPct, setPowerPct] = useState(74);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [result, setResult] = useState<ResultSummary | null>(null);

  const [hud, setHud] = useState({
    score: 0,
    destructionPct: 0,
    blocksRemaining: level?.blocks.length ?? 0,
    blocksTotal: level?.blocks.length ?? 0,
    projectilesRemaining: level?.projectiles.length ?? 0,
    activeInFlight: false,
    lastChainBreaks: 0,
  });

  const env = KINGDOM_ENVIRONMENTS.find((k) => k.id === level?.kingdomId) || KINGDOM_ENVIRONMENTS[0];
  const settings = activeAccount?.settings;

  useEffect(() => {
    if (!level || !canvasRef.current) return;
    setResult(null);
    setPaused(false);
    setSelectedIdx(0);
    setAngleDeg(42);
    setPowerPct(74);

    if (settings) {
      siegeAudio.applySettings(settings);
    }
    const kingdomIdx = KINGDOM_ENVIRONMENTS.findIndex((k) => k.id === level.kingdomId);
    siegeAudio.startAmbientMusic(Math.max(0, kingdomIdx));

    const eng = new SiegePhysicsEngine(
      canvasRef.current,
      level,
      {
        onHudUpdate: (nextHud) => setHud(nextHud),
        onLevelComplete: (summary) => {
          const storeResult = recordLevelAttempt({
            levelId: level.id,
            won: summary.won,
            score: summary.score,
            stars: summary.stars,
            destructionPct: summary.destructionPct,
            projectilesUsed: summary.projectilesUsed,
            projectilesTotal: level.projectiles.length,
            maxSingleShotBreaks: summary.maxSingleShotBreaks,
          });
          setResult({ ...summary, storeResult });
        },
      },
      {
        screenShake: settings?.screenShake ?? true,
        particleQuality: settings?.particleQuality ?? "high",
        showTrajectory: settings?.showTrajectory ?? true,
      },
    );

    engineRef.current = eng;
    return () => {
      eng.dispose();
      engineRef.current = null;
      siegeAudio.stopAmbientMusic();
    };
  }, [levelId]);

  // Sync keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      if (e.code === "Space") {
        e.preventDefault();
        eng.launchProjectile();
      } else if (e.code === "ArrowUp") {
        e.preventDefault();
        setAngleDeg((a) => {
          const next = Math.min(82, a + 2);
          eng.setAim(next, eng.aimPowerPct);
          return next;
        });
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        setAngleDeg((a) => {
          const next = Math.max(8, a - 2);
          eng.setAim(next, eng.aimPowerPct);
          return next;
        });
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        setPowerPct((p) => {
          const next = Math.min(100, p + 3);
          eng.setAim(eng.aimAngleDeg, next);
          return next;
        });
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        setPowerPct((p) => {
          const next = Math.max(15, p - 3);
          eng.setAim(eng.aimAngleDeg, next);
          return next;
        });
      } else if (e.key.toLowerCase() === "r") {
        setResult(null);
        setPaused(false);
        setSelectedIdx(0);
        eng.resetLevel();
      } else if (e.key.toLowerCase() === "p" || e.key === "Escape") {
        setPaused((prev) => {
          eng.setPaused(!prev);
          return !prev;
        });
      } else if (e.key >= "1" && e.key <= "6") {
        const idx = Number(e.key) - 1;
        if (idx < eng.availableProjectiles.length) {
          eng.selectProjectile(idx);
          setSelectedIdx(idx);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!level) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <h1 className="font-display text-2xl text-[#E8DCC4]">Level Not Found</h1>
        <p className="mt-2 text-sm text-[#9A968E]">The requested siege stage does not exist.</p>
        <Link
          to="/kingdoms"
          className="mt-6 inline-block rounded-md bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#0B0F14]"
        >
          Back to Kingdoms
        </Link>
      </div>
    );
  }

  const remainingProjectiles: ProjectileId[] =
    engineRef.current?.availableProjectiles ?? level.projectiles;
  const activeProjId = remainingProjectiles[selectedIdx] || remainingProjectiles[0] || "stone_ball";
  const activeProjSpec = PROJECTILE_SPECS.find((p) => p.id === activeProjId) || PROJECTILE_SPECS[0];

  const handleRestart = () => {
    setResult(null);
    setPaused(false);
    setSelectedIdx(0);
    engineRef.current?.resetLevel();
  };

  const handleTogglePause = () => {
    const next = !paused;
    setPaused(next);
    engineRef.current?.setPaused(next);
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && wrapperRef.current) {
        await wrapperRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore browser fullscreen restriction
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !(settings?.sfxMuted && settings?.musicMuted);
    siegeAudio.applySettings({
      musicVolume: settings?.musicVolume ?? 0.45,
      sfxVolume: settings?.sfxVolume ?? 0.75,
      musicMuted: nextMuted,
      sfxMuted: nextMuted,
    });
    updateSettings({ musicMuted: nextMuted, sfxMuted: nextMuted });
  };

  const allMuted = Boolean(settings?.sfxMuted && settings?.musicMuted);

  return (
    <div ref={wrapperRef} className="flex min-h-[calc(100vh-61px)] flex-col bg-[#0B0F14]">
      {/* Top Gameplay HUD Bar */}
      <div className="border-b border-[#D4AF37]/20 bg-[#111822] px-4 py-2.5">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              to={`/kingdoms/${level.kingdomId}`}
              className="flex items-center gap-1.5 rounded-md border border-white/10 bg-[#1C2633] px-3 py-1.5 text-xs font-medium text-[#E8DCC4] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Levels
            </Link>
            <div>
              <h1 className="font-display text-sm font-bold text-[#E8DCC4] sm:text-base">
                Level {level.levelNumber}: {level.name}
              </h1>
              <p className="text-xs text-[#9A968E]">
                {env.name} · {level.difficulty} · Wind {level.wind === 0 ? "Calm" : `${level.wind > 0 ? "+" : ""}${Math.round(level.wind * 100)}`}
              </p>
            </div>
          </div>

          {/* Live Score & Destruction Progress */}
          <div className="flex flex-wrap items-center gap-6 tabular-nums">
            <div className="min-w-[175px]">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#9A968E]">Destruction</span>
                <span className="font-mono font-semibold text-[#D4AF37]">
                  {hud.destructionPct}% / {level.targetDestructionPct}%
                </span>
              </div>
              <div className="relative mt-1 h-2 w-full overflow-hidden rounded-full bg-[#1C2633]">
                <div
                  className="h-full bg-[#D4AF37] transition-all duration-200"
                  style={{ width: `${Math.min(100, hud.destructionPct)}%` }}
                />
                {/* 60% / 80% / 95% star threshold ticks */}
                <span className="absolute top-0 bottom-0 w-px bg-white/50" style={{ left: `${level.targetDestructionPct}%` }} />
                <span className="absolute top-0 bottom-0 w-px bg-white/50" style={{ left: `${level.twoStarPct}%` }} />
                <span className="absolute top-0 bottom-0 w-px bg-white/50" style={{ left: `${level.threeStarPct}%` }} />
              </div>
            </div>

            <div className="text-right">
              <div className="text-[11px] text-[#9A968E]">Score</div>
              <div className="font-mono text-sm font-semibold text-[#E8DCC4]">
                {hud.score.toLocaleString()}
              </div>
            </div>

            <div className="text-right">
              <div className="text-[11px] text-[#9A968E]">Ammo</div>
              <div className="font-mono text-sm font-semibold text-[#D4AF37]">
                {hud.projectilesRemaining}
              </div>
            </div>

            {/* Utility buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={allMuted ? "Unmute audio" : "Mute audio"}
                className="flex h-9 w-9 items-center justify-center rounded-md border border-white/10 bg-[#1C2633] text-[#E8DCC4] hover:border-[#D4AF37]"
              >
                {allMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={handleTogglePause}
                aria-label={paused ? "Resume game" : "Pause game"}
                className="flex h-9 w-9 items-center justify-center rounded-md border border-white/10 bg-[#1C2633] text-[#E8DCC4] hover:border-[#D4AF37]"
              >
                {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={handleRestart}
                aria-label="Restart level"
                className="flex h-9 w-9 items-center justify-center rounded-md border border-white/10 bg-[#1C2633] text-[#E8DCC4] hover:border-[#D4AF37]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label="Toggle fullscreen"
                className="flex h-9 w-9 items-center justify-center rounded-md border border-white/10 bg-[#1C2633] text-[#E8DCC4] hover:border-[#D4AF37]"
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
              <Link
                to="/settings"
                aria-label="Game settings"
                className="flex h-9 w-9 items-center justify-center rounded-md border border-white/10 bg-[#1C2633] text-[#E8DCC4] hover:border-[#D4AF37]"
              >
                <Settings className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Responsive 2.5D Physics Canvas Container */}
      <div className="relative flex flex-1 items-center justify-center bg-[#090D12] p-2 sm:p-4">
        <div className="relative w-full max-w-[1400px] overflow-hidden rounded-xl border border-[#D4AF37]/25 shadow-2xl">
          <canvas
            ref={canvasRef}
            width={ARENA_WIDTH}
            height={ARENA_HEIGHT}
            className="block aspect-[1400/760] w-full cursor-crosshair touch-none bg-[#0B0F14]"
          />

          {/* Pause Overlay */}
          {paused && !result && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0B0F14]/82">
              <div className="w-full max-w-sm rounded-xl border border-[#D4AF37]/40 bg-[#141C26] p-6 text-center shadow-2xl">
                <h2 className="font-display text-2xl font-bold text-[#E8DCC4]">Siege Paused</h2>
                <p className="mt-2 text-sm text-[#9A968E]">
                  Drag from the launcher to aim, or use sliders and keyboard arrows.
                </p>
                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="rounded-md bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#0B0F14] hover:bg-[#E3C14E]"
                  >
                    Resume Siege
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="rounded-md border border-white/15 bg-[#1C2633] px-4 py-2.5 text-sm font-medium text-[#E8DCC4] hover:border-[#D4AF37]"
                  >
                    Restart Fortress
                  </button>
                  <Link
                    to="/dashboard"
                    className="rounded-md border border-white/10 px-4 py-2 text-sm text-[#9A968E] hover:text-[#E8DCC4]"
                  >
                    Return to Dashboard
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Victory / Defeat Result Modal */}
          {result && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B0F14]/86 p-4">
              <div className="w-full max-w-md rounded-xl border border-[#D4AF37]/50 bg-[#131A24] p-6 text-center shadow-2xl">
                <p className="text-xs font-semibold tracking-widest text-[#D4AF37]">
                  Level {level.levelNumber} · {env.name}
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold text-[#E8DCC4]">
                  {result.won ? "Fortress Conquered" : "Siege Repelled"}
                </h2>

                {/* Animated Star Display */}
                <div className="my-5 flex items-center justify-center gap-3">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`h-10 w-10 transition-transform duration-300 ${
                        s <= result.stars
                          ? "scale-105 fill-[#D4AF37] text-[#D4AF37]"
                          : "text-[#394556]"
                      }`}
                    />
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-lg border border-white/10 bg-[#0E141C] p-4 text-left text-xs tabular-nums">
                  <div>
                    <div className="text-[#9A968E]">Final Score</div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-[#D4AF37]">
                      {result.score.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#9A968E]">Personal Best</div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-[#E8DCC4]">
                      {Math.max(result.score, result.storeResult.previousBest).toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#9A968E]">Destruction</div>
                    <div className="mt-0.5 font-mono text-sm font-semibold text-[#E8DCC4]">
                      {result.destructionPct}% (Target {level.targetDestructionPct}%)
                    </div>
                  </div>
                  <div>
                    <div className="text-[#9A968E]">Projectiles Used</div>
                    <div className="mt-0.5 font-mono text-sm font-semibold text-[#E8DCC4]">
                      {result.projectilesUsed} / {level.projectiles.length}
                    </div>
                  </div>
                </div>

                {result.storeResult.newlyUnlockedAchievements.length > 0 && (
                  <div className="mt-4 rounded-lg border border-[#D4AF37]/30 bg-[#1B232E] p-3 text-left">
                    <p className="text-xs font-semibold text-[#D4AF37]">Achievements Unlocked</p>
                    <div className="mt-1.5 space-y-1">
                      {result.storeResult.newlyUnlockedAchievements.map((achId) => {
                        const def = ACHIEVEMENT_DEFS.find((a) => a.id === achId);
                        return (
                          <p key={achId} className="text-xs text-[#E8DCC4]">
                            {def?.title} — <span className="text-[#9A968E]">{def?.description}</span>
                          </p>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="rounded-md border border-white/15 bg-[#1C2633] px-4 py-2.5 text-sm font-medium text-[#E8DCC4] hover:border-[#D4AF37]"
                  >
                    Retry
                  </button>
                  {result.won && nextLevel && (
                    <button
                      type="button"
                      onClick={() => navigate(`/play/${nextLevel.id}`)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#0B0F14] hover:bg-[#E4C24F]"
                    >
                      Next Level
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  )}
                  <Link
                    to="/dashboard"
                    className="rounded-md border border-white/10 px-4 py-2.5 text-sm text-[#9A968E] hover:text-[#E8DCC4]"
                  >
                    Dashboard
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Accessible Firing & Projectile Inventory Bar */}
      <div className="border-t border-[#D4AF37]/20 bg-[#111822] px-4 py-3">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4">
          {/* Projectile Inventory */}
          <div className="flex flex-wrap items-center gap-2">
            {remainingProjectiles.length === 0 ? (
              <span className="text-xs text-[#9A968E]">No projectiles remaining — awaiting debris settle</span>
            ) : (
              remainingProjectiles.map((projId, idx) => {
                const spec = PROJECTILE_SPECS.find((p) => p.id === projId) || PROJECTILE_SPECS[0];
                const isSelected = idx === selectedIdx;
                return (
                  <button
                    key={`${projId}_${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedIdx(idx);
                      engineRef.current?.selectProjectile(idx);
                    }}
                    className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? "border-[#D4AF37] bg-[#243142] text-[#E8DCC4]"
                        : "border-white/10 bg-[#18212D] text-[#9A968E] hover:text-[#E8DCC4]"
                    }`}
                  >
                    <span
                      className="inline-block h-3 w-3 rounded-full border border-black/40"
                      style={{ backgroundColor: spec.colorHex }}
                    />
                    {spec.name.replace("Standard ", "").replace("Magical ", "")}
                  </button>
                );
              })
            )}
          </div>

          {/* Active Projectile Info */}
          <div className="hidden text-xs text-[#9A968E] xl:block">
            <span className="font-medium text-[#E8DCC4]">{activeProjSpec.name}:</span>{" "}
            {activeProjSpec.specialAbility}
          </div>

          {/* Accessible Angle + Power + Fire Controls */}
          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            <label className="flex items-center gap-2 text-xs text-[#E8DCC4]">
              <span className="w-16 text-[#9A968E]">Angle {angleDeg}°</span>
              <input
                type="range"
                min={8}
                max={82}
                value={angleDeg}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setAngleDeg(v);
                  engineRef.current?.setAim(v, powerPct);
                }}
                className="w-24 accent-[#D4AF37]"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-[#E8DCC4]">
              <span className="w-16 text-[#9A968E]">Power {powerPct}%</span>
              <input
                type="range"
                min={15}
                max={100}
                value={powerPct}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setPowerPct(v);
                  engineRef.current?.setAim(angleDeg, v);
                }}
                className="w-24 accent-[#D4AF37]"
              />
            </label>
            <button
              type="button"
              onClick={() => engineRef.current?.launchProjectile()}
              disabled={hud.projectilesRemaining === 0 || paused || Boolean(result)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#C84B31] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#DC5A3F] disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Crosshair className="h-3.5 w-3.5" />
              Fire
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
