import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Award, Crosshair, Settings, Star, Trophy } from "lucide-react";
import { HeraldicAvatar } from "../components/HeraldicAvatar";
import { getLevelById } from "../data/levels";
import { KINGDOM_ENVIRONMENTS } from "../data/siegeData";
import { ACHIEVEMENT_DEFS, computePlayerRank } from "../services/storageService";
import { useGameStore } from "../stores/useGameStore";

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeAccount, getLocalLeaderboard } = useGameStore();

  if (!activeAccount) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#E8DCC4]">Commander Dashboard</h1>
        <p className="mt-3 text-sm text-[#9A968E]">
          Sign in, create a local profile, or start Guest Mode to track real siege scores, stars,
          achievements, and destruction analytics.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/auth/login"
            className="rounded-md bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#0B0F14]"
          >
            Sign In / Guest Mode
          </Link>
        </div>
      </div>
    );
  }

  const { progress } = activeAccount;
  const totalScore = Object.values(progress.bestScores).reduce((s, v) => s + v, 0);
  const totalStars = Object.values(progress.earnedStars).reduce((s, v) => s + v, 0);
  const completedCount = progress.completedLevels.length;
  const attemptsCount = progress.history.length;
  const winsCount = progress.history.filter((h) => h.won).length;
  const winRate = attemptsCount > 0 ? Math.round((winsCount / attemptsCount) * 100) : 0;
  const avgDestruction =
    attemptsCount > 0
      ? Math.round(progress.history.reduce((s, h) => s + h.destructionPct, 0) / attemptsCount)
      : 0;

  const highestUnlockedId =
    progress.unlockedLevels[progress.unlockedLevels.length - 1] || "gv-1";
  const currentLevelObj = getLevelById(highestUnlockedId);
  const currentKingdomObj = KINGDOM_ENVIRONMENTS.find(
    (k) => k.id === (currentLevelObj?.kingdomId || "green_valley"),
  );
  const rank = computePlayerRank(totalScore, totalStars);

  // Chart data derived exclusively from saved player gameplay history
  const chartData = [...progress.history]
    .slice(0, 14)
    .reverse()
    .map((h, i) => ({
      attempt: `#${i + 1} L${h.levelNumber}`,
      score: h.score,
      destruction: h.destructionPct,
    }));

  const leaderboard = getLocalLeaderboard();

  return (
    <div className="mx-auto max-w-[1360px] space-y-8 px-6 py-10">
      {/* Player Profile Header */}
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-xl border border-[#D4AF37]/30 bg-[#121923] p-6">
        <div className="flex items-center gap-4">
          <HeraldicAvatar avatarId={activeAccount.avatarId} size={64} />
          <div>
            <p className="text-xs font-medium text-[#D4AF37]">
              {rank} · {activeAccount.isGuest ? "Guest Profile" : "Local Commander Account"}
            </p>
            <h1 className="mt-0.5 font-display text-2xl font-bold text-[#E8DCC4]">
              {activeAccount.username}
            </h1>
            <p className="mt-1 text-xs text-[#9A968E]">
              Current Realm: {currentKingdomObj?.name} · Highest Unlocked: Level{" "}
              {currentLevelObj?.levelNumber ?? 1} ({currentLevelObj?.name})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(`/play/${highestUnlockedId}`)}
            className="inline-flex items-center gap-2 rounded-md bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#0B0F14] hover:bg-[#E4C24F]"
          >
            <Crosshair className="h-4 w-4" />
            Continue Playing
          </button>
          <Link
            to="/settings"
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#1C2633] px-4 py-2.5 text-xs font-medium text-[#E8DCC4] hover:border-[#D4AF37]"
          >
            <Settings className="h-4 w-4" />
            Settings
          </Link>
        </div>
      </div>

      {/* Real Computed Telemetry KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6 tabular-nums">
        {[
          { label: "Total Score", value: totalScore.toLocaleString() },
          { label: "Stars Earned", value: `${totalStars} / 90` },
          { label: "Levels Completed", value: `${completedCount} / 30` },
          { label: "Win Rate", value: `${winRate}%` },
          { label: "Avg Destruction", value: `${avgDestruction}%` },
          { label: "Shots Fired", value: progress.totalProjectilesLaunched.toLocaleString() },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-white/10 bg-[#121923] p-4">
            <div className="text-xs text-[#9A968E]">{kpi.label}</div>
            <div className="mt-1.5 font-mono text-xl font-bold text-[#E8DCC4]">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Recharts Analytics */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#121923] p-6">
          <h2 className="font-display text-lg font-bold text-[#E8DCC4]">Score History</h2>
          <p className="mt-0.5 text-xs text-[#9A968E]">
            Calculated directly from your saved level attempts.
          </p>
          <div className="mt-4 h-56 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222E3E" />
                  <XAxis dataKey="attempt" stroke="#9A968E" fontSize={11} />
                  <YAxis stroke="#9A968E" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0B0F14",
                      border: "1px solid rgba(212,175,55,0.35)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#D4AF37"
                    fill="#D4AF37"
                    fillOpacity={0.22}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-white/10 text-xs text-[#9A968E]">
                Complete your first siege attempt to populate score history.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121923] p-6">
          <h2 className="font-display text-lg font-bold text-[#E8DCC4]">Destruction Performance</h2>
          <p className="mt-0.5 text-xs text-[#9A968E]">
            Fortress destruction percentage per recent siege attempt.
          </p>
          <div className="mt-4 h-56 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222E3E" />
                  <XAxis dataKey="attempt" stroke="#9A968E" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#9A968E" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0B0F14",
                      border: "1px solid rgba(212,175,55,0.35)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="destruction" name="Destruction %" fill="#62A9C7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-white/10 text-xs text-[#9A968E]">
                No siege runs recorded yet — launch an assault on Green Valley!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Achievements & Local Leaderboard */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-white/10 bg-[#121923] p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#E8DCC4]">
              Achievement Medals
            </h2>
            <span className="font-mono text-xs text-[#D4AF37] tabular-nums">
              {progress.achievements.length} / {ACHIEVEMENT_DEFS.length} Unlocked
            </span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {ACHIEVEMENT_DEFS.map((ach) => {
              const unlocked = progress.achievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`flex items-start gap-3 rounded-lg border p-3.5 ${
                    unlocked
                      ? "border-[#D4AF37]/45 bg-[#1B2430]"
                      : "border-white/5 bg-[#0D131B] opacity-55"
                  }`}
                >
                  <Award
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      unlocked ? "text-[#D4AF37]" : "text-[#586575]"
                    }`}
                  />
                  <div>
                    <div className="text-xs font-semibold text-[#E8DCC4]">{ach.title}</div>
                    <p className="mt-0.5 text-[11px] text-[#9A968E]">{ach.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Local Browser Leaderboard */}
        <div className="rounded-xl border border-white/10 bg-[#121923] p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#E8DCC4]">
                Local Browser Leaderboard
              </h2>
              <p className="text-[11px] text-[#9A968E]">
                Ranked across local profiles saved on this browser only (not online).
              </p>
            </div>
            <Trophy className="h-5 w-5 text-[#D4AF37]" />
          </div>

          <div className="mt-4 divide-y divide-white/10 tabular-nums">
            {leaderboard.map((row, idx) => (
              <div
                key={row.accountId}
                className={`flex items-center justify-between py-3 text-xs ${
                  row.accountId === activeAccount.id ? "text-[#D4AF37]" : "text-[#E8DCC4]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-5 font-mono text-[#9A968E]">#{idx + 1}</span>
                  <HeraldicAvatar avatarId={row.avatarId} size={32} />
                  <div>
                    <div className="font-semibold">
                      {row.username}
                      {row.accountId === activeAccount.id ? " (You)" : ""}
                    </div>
                    <div className="text-[11px] text-[#9A968E]">
                      {row.completedLevels} levels · {row.totalStars} stars
                    </div>
                  </div>
                </div>
                <div className="font-mono font-semibold">{row.totalScore.toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Gameplay History */}
      <div className="rounded-xl border border-white/10 bg-[#121923] p-6">
        <h2 className="font-display text-lg font-bold text-[#E8DCC4]">Recent Siege History</h2>
        {progress.history.length === 0 ? (
          <p className="mt-3 text-xs text-[#9A968E]">
            No battles fought yet. Launch your first siege from the Campaign tab!
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="border-b border-white/10 text-[#9A968E]">
                <tr>
                  <th className="py-2.5 pr-4">Level</th>
                  <th className="py-2.5 pr-4">Outcome</th>
                  <th className="py-2.5 pr-4">Destruction</th>
                  <th className="py-2.5 pr-4">Stars</th>
                  <th className="py-2.5 pr-4">Score</th>
                  <th className="py-2.5">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {progress.history.slice(0, 10).map((att) => (
                  <tr key={att.id}>
                    <td className="py-2.5 pr-4 font-medium text-[#E8DCC4]">
                      Level {att.levelNumber}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className={att.won ? "text-[#7AC786]" : "text-[#E07A68]"}>
                        {att.won ? "Victory" : "Defeat"}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">{att.destructionPct}%</td>
                    <td className="py-2.5 pr-4">
                      <span className="inline-flex items-center gap-0.5 text-[#D4AF37]">
                        <Star className="h-3.5 w-3.5 fill-[#D4AF37]" /> {att.stars}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">{att.score.toLocaleString()}</td>
                    <td className="py-2.5 text-[#9A968E]">
                      {new Date(att.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
