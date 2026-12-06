import React, { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Download, LogOut, Maximize2, RotateCcw, Upload } from "lucide-react";
import { DEFAULT_SETTINGS } from "../services/storageService";
import { useGameStore } from "../stores/useGameStore";
import { siegeAudio } from "../three/siegeAudio";

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    activeAccount,
    updateSettings,
    resetActiveProgress,
    exportActiveProgress,
    importActiveProgress,
    logout,
  } = useGameStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const settings = activeAccount?.settings || DEFAULT_SETTINGS;

  const patchSetting = (patch: Partial<typeof settings>) => {
    const merged = { ...settings, ...patch };
    siegeAudio.applySettings(merged);
    updateSettings(patch);
  };

  const handleExport = () => {
    const json = exportActiveProgress();
    if (!json) {
      setStatusMsg({ type: "err", text: "Sign in or start Guest Mode to export progress." });
      return;
    }
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `castle_destroyer_${activeAccount?.username || "save"}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ type: "ok", text: "Progress exported to JSON file." });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importActiveProgress(text);
    if (res.ok) {
      setStatusMsg({ type: "ok", text: "Progress JSON validated and restored." });
    } else {
      setStatusMsg({ type: "err", text: res.error || "Import failed." });
    }
    e.target.value = "";
  };

  const handleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen restriction
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-6 py-10">
      <div className="border-b border-[#D4AF37]/20 pb-5">
        <p className="text-xs font-medium text-[#D4AF37]">
          Per-Account Local Preferences · Audio, Visuals & Save Data
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#E8DCC4]">Settings</h1>
      </div>

      {statusMsg && (
        <div
          className={`rounded-lg border px-4 py-3 text-xs ${
            statusMsg.type === "ok"
              ? "border-[#D4AF37]/40 bg-[#1B261E] text-[#D8F0D2]"
              : "border-[#C84B31]/50 bg-[#2A1614] text-[#F5D0C7]"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {!activeAccount && (
        <div className="rounded-xl border border-[#D4AF37]/30 bg-[#121923] p-5 text-xs text-[#B8B0A0]">
          You are not currently signed into a local account.{" "}
          <Link to="/auth/login" className="font-semibold text-[#D4AF37] underline">
            Sign in or activate Guest Mode
          </Link>{" "}
          to save settings and manage progress backups.
        </div>
      )}

      {/* Audio Settings */}
      <section className="rounded-xl border border-white/10 bg-[#121923] p-6">
        <h2 className="font-display text-lg font-bold text-[#E8DCC4]">Audio Controls</h2>
        <div className="mt-4 space-y-4 text-xs tabular-nums">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="flex-1">
              <div className="mb-1 flex justify-between">
                <span className="text-[#B8B0A0]">Background Music Volume</span>
                <span className="font-mono text-[#D4AF37]">
                  {settings.musicMuted ? "Muted" : `${Math.round(settings.musicVolume * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume}
                onChange={(e) => patchSetting({ musicVolume: Number(e.target.value) })}
                className="w-full accent-[#D4AF37]"
              />
            </label>
            <label className="flex items-center gap-2 text-[#E8DCC4]">
              <input
                type="checkbox"
                checked={settings.musicMuted}
                onChange={(e) => patchSetting({ musicMuted: e.target.checked })}
                className="h-4 w-4 accent-[#D4AF37]"
              />
              Mute Music
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="flex-1">
              <div className="mb-1 flex justify-between">
                <span className="text-[#B8B0A0]">Sound Effects Volume</span>
                <span className="font-mono text-[#D4AF37]">
                  {settings.sfxMuted ? "Muted" : `${Math.round(settings.sfxVolume * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => patchSetting({ sfxVolume: Number(e.target.value) })}
                className="w-full accent-[#D4AF37]"
              />
            </label>
            <label className="flex items-center gap-2 text-[#E8DCC4]">
              <input
                type="checkbox"
                checked={settings.sfxMuted}
                onChange={(e) => patchSetting({ sfxMuted: e.target.checked })}
                className="h-4 w-4 accent-[#D4AF37]"
              />
              Mute SFX
            </label>
          </div>
        </div>
      </section>

      {/* Graphics & Accessibility */}
      <section className="rounded-xl border border-white/10 bg-[#121923] p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#E8DCC4]">Graphics & Comfort</h2>
          <button
            type="button"
            onClick={handleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#1C2633] px-3 py-1.5 text-xs text-[#E8DCC4] hover:border-[#D4AF37]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Toggle Fullscreen
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 text-xs">
          <label className="block">
            <span className="text-[#B8B0A0]">Graphics Quality</span>
            <select
              value={settings.graphicsQuality}
              onChange={(e) =>
                patchSetting({ graphicsQuality: e.target.value as "low" | "medium" | "high" })
              }
              className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B0F14] px-3 py-2 text-[#E8DCC4]"
            >
              <option value="low">Low (Battery Saver)</option>
              <option value="medium">Medium</option>
              <option value="high">High (Crisp Textures)</option>
            </select>
          </label>

          <label className="block">
            <span className="text-[#B8B0A0]">Particle Density</span>
            <select
              value={settings.particleQuality}
              onChange={(e) =>
                patchSetting({ particleQuality: e.target.value as "low" | "medium" | "high" })
              }
              className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B0F14] px-3 py-2 text-[#E8DCC4]"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High (Full Debris & Sparks)</option>
            </select>
          </label>

          <label className="flex items-center justify-between rounded-md border border-white/10 bg-[#0B0F14] px-3.5 py-2.5">
            <span>Camera Impact Screen Shake</span>
            <input
              type="checkbox"
              checked={settings.screenShake}
              onChange={(e) => patchSetting({ screenShake: e.target.checked })}
              className="h-4 w-4 accent-[#D4AF37]"
            />
          </label>

          <label className="flex items-center justify-between rounded-md border border-white/10 bg-[#0B0F14] px-3.5 py-2.5">
            <span>Show Predicted Trajectory Dots</span>
            <input
              type="checkbox"
              checked={settings.showTrajectory}
              onChange={(e) => patchSetting({ showTrajectory: e.target.checked })}
              className="h-4 w-4 accent-[#D4AF37]"
            />
          </label>

          <label className="flex items-center justify-between rounded-md border border-white/10 bg-[#0B0F14] px-3.5 py-2.5 sm:col-span-2">
            <span>Reduced Motion Mode</span>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) => patchSetting({ reducedMotion: e.target.checked })}
              className="h-4 w-4 accent-[#D4AF37]"
            />
          </label>
        </div>
      </section>

      {/* Control Instructions */}
      <section className="rounded-xl border border-white/10 bg-[#121923] p-6">
        <h2 className="font-display text-lg font-bold text-[#E8DCC4]">Control Reference</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 text-xs text-[#B8B0A0]">
          <p><strong className="text-[#E8DCC4]">Mouse / Touch Drag:</strong> Pull back from launcher and release to fire.</p>
          <p><strong className="text-[#E8DCC4]">Arrow Keys:</strong> Up/Down adjusts Angle, Left/Right adjusts Power.</p>
          <p><strong className="text-[#E8DCC4]">Spacebar:</strong> Launch currently loaded projectile.</p>
          <p><strong className="text-[#E8DCC4]">Keys 1–6 / R / P:</strong> Switch ammo / Restart level / Pause siege.</p>
        </div>
      </section>

      {/* Save Management & Account Actions */}
      <section className="rounded-xl border border-white/10 bg-[#121923] p-6">
        <h2 className="font-display text-lg font-bold text-[#E8DCC4]">
          Progress Backup & Account
        </h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D4AF37]/40 bg-[#1C2633] px-4 py-2 text-xs font-medium text-[#E8DCC4] hover:border-[#D4AF37]"
          >
            <Download className="h-3.5 w-3.5" />
            Export Progress JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#1C2633] px-4 py-2 text-xs font-medium text-[#E8DCC4] hover:border-[#D4AF37]"
          >
            <Upload className="h-3.5 w-3.5" />
            Import Progress JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          {activeAccount && !confirmReset && (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#C84B31]/45 bg-[#2A1614] px-4 py-2 text-xs font-medium text-[#F5CFC7] hover:border-[#C84B31]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Progress
            </button>
          )}

          {activeAccount && confirmReset && (
            <div className="flex items-center gap-2 rounded-md border border-[#C84B31] bg-[#2A1614] px-3 py-1.5 text-xs">
              <span className="text-[#F5CFC7]">Reset all levels & stars?</span>
              <button
                type="button"
                onClick={() => {
                  resetActiveProgress();
                  setConfirmReset(false);
                  setStatusMsg({ type: "ok", text: "Campaign progress has been reset." });
                }}
                className="rounded bg-[#C84B31] px-2.5 py-1 font-semibold text-white"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1 text-[#B8B0A0] hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}

          {activeAccount && (
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/");
              }}
              className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#E8DCC4] hover:border-[#D4AF37]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
