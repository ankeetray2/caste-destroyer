import React, { useEffect, useRef, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Brain, Crosshair, RotateCcw, Send, Zap } from "lucide-react";
import { CAMPAIGN_LEVELS } from "../data/levels";
import { PROJECTILE_SPECS } from "../data/siegeData";
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  LiveTelemetry,
  PhysicsLabConfig,
  SiegePhysicsEngine,
} from "../physics/siegeEngine";

const LAB_LEVEL = {
  ...CAMPAIGN_LEVELS[2], // Riverstone Keep mixed wood/stone/brick/glass structure
  id: "lab-sandbox",
  name: "Ballistics Test Range",
  projectiles: [
    "stone_ball",
    "iron_ball",
    "fireball",
    "ice_ball",
    "arcane_orb",
    "lightning_orb",
  ] as typeof CAMPAIGN_LEVELS[2]["projectiles"],
};

export const PhysicsLabPage: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SiegePhysicsEngine | null>(null);

  const [angle, setAngle] = useState(44);
  const [power, setPower] = useState(74);
  const [projIndex, setProjIndex] = useState(0);

  const [config, setConfig] = useState<PhysicsLabConfig>({
    gravity: 1.0,
    projectileMass: 1.0,
    friction: 0.65,
    airResistance: 0.014,
    restitution: 0.28,
    durabilityMultiplier: 1.0,
    showDebug: true,
  });

  const [telemetry, setTelemetry] = useState<LiveTelemetry>({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    speed: 0,
    acceleration: 0,
    kineticEnergy: 0,
    momentum: 0,
    collisionCount: 0,
    flightTime: 0,
    destructionPct: 0,
    score: 0,
    activeProjectileInFlight: false,
    trajectorySamples: [],
  });

  // Gemini AI Siege & Physics Director state
  const [aiMode, setAiMode] = useState<"fast" | "deep_carbon" | "deep_hydrogen">("fast");
  const [aiPrompt, setAiPrompt] = useState(
    "Explain how increasing projectile mass and lowering air resistance changes impulse transfer against stone walls.",
  );
  const [aiResponse, setAiResponse] = useState<string>("");
  const [aiMeta, setAiMeta] = useState<{ model: string; latencyMs: number } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const eng = new SiegePhysicsEngine(
      canvasRef.current,
      LAB_LEVEL,
      {
        onHudUpdate: () => {},
        onTelemetry: (t) => setTelemetry(t),
      },
      {
        isLabMode: true,
        labConfig: config,
        screenShake: true,
        particleQuality: "high",
        showTrajectory: true,
      },
    );
    eng.setAim(angle, power);
    engineRef.current = eng;
    return () => {
      eng.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.updateLabConfig(config);
  }, [config]);

  const handleFire = () => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.selectProjectile(projIndex);
    eng.setAim(angle, power);
    eng.launchProjectile();
  };

  const handleReset = () => {
    engineRef.current?.resetLevel();
    setTelemetry((prev) => ({
      ...prev,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      speed: 0,
      acceleration: 0,
      kineticEnergy: 0,
      momentum: 0,
      collisionCount: 0,
      flightTime: 0,
      destructionPct: 0,
      trajectorySamples: [],
    }));
  };

  const handleAskDirector = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || aiLoading) return;
    setAiLoading(true);
    setAiError(null);

    const contextSummary = `Gravity=${config.gravity.toFixed(2)}g, MassScale=${config.projectileMass.toFixed(2)}x, Angle=${angle}deg, Power=${power}%, Friction=${config.friction.toFixed(2)}, AirDrag=${config.airResistance.toFixed(3)}, Restitution=${config.restitution.toFixed(2)}, LastKE=${telemetry.kineticEnergy}, Collisions=${telemetry.collisionCount}, Destruction=${telemetry.destructionPct}%.`;

    try {
      const endpoint = aiMode === "fast" ? "/api/director/fast" : "/api/director/deep";
      const body =
        aiMode === "fast"
          ? { prompt: aiPrompt, context: contextSummary }
          : {
              prompt: aiPrompt,
              context: contextSummary,
              engine: aiMode === "deep_hydrogen" ? "hydrogen" : "carbon",
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        text?: string;
        model?: string;
        latencyMs?: number;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "Unable to complete analysis request.");
      }
      setAiResponse(data.text || "");
      setAiMeta({ model: data.model || endpoint, latencyMs: data.latencyMs || 0 });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Network error contacting Gemini backend.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D4AF37]/20 pb-5">
        <div>
          <p className="text-xs font-medium text-[#D4AF37]">
            Interactive Matter.js Mechanics Sandbox · Isolated From Campaign Scores
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#E8DCC4]">
            Physics Laboratory
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleFire}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#C84B31] px-4 py-2 text-xs font-semibold text-white hover:bg-[#DD5A3F]"
          >
            <Crosshair className="h-3.5 w-3.5" />
            Launch Experiment
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#1C2633] px-4 py-2 text-xs font-medium text-[#E8DCC4] hover:border-[#D4AF37]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Range
          </button>
        </div>
      </div>

      {/* Main Canvas + Parameter Controls Split */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="overflow-hidden rounded-xl border border-[#D4AF37]/25 bg-[#090D12]">
            <canvas
              ref={canvasRef}
              width={ARENA_WIDTH}
              height={ARENA_HEIGHT}
              className="block aspect-[1400/760] w-full cursor-crosshair touch-none"
            />
          </div>

          {/* Live Physics Telemetry Bar */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
            {[
              { label: "Position (x, y)", val: `${telemetry.x}, ${telemetry.y} px` },
              { label: "Velocity (vx, vy)", val: `${telemetry.vx}, ${telemetry.vy}` },
              { label: "Kinetic Energy", val: `${telemetry.kineticEnergy} J` },
              { label: "Momentum (p=mv)", val: `${telemetry.momentum} kg·m/s` },
              { label: "Acceleration", val: `${telemetry.acceleration} m/s²` },
              { label: "Flight Time", val: `${telemetry.flightTime} s` },
              { label: "Collisions", val: `${telemetry.collisionCount}` },
              { label: "Destruction", val: `${telemetry.destructionPct}%` },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-white/10 bg-[#121923] px-3.5 py-2.5"
              >
                <div className="text-[11px] text-[#9A968E]">{item.label}</div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-[#E8DCC4]">
                  {item.val}
                </div>
              </div>
            ))}
          </div>

          {/* Recharts Live Trajectory & Kinetic Energy Plot */}
          <div className="mt-5 rounded-xl border border-white/10 bg-[#121923] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#E8DCC4]">
                Trajectory Elevation & Kinetic Energy Curve
              </h2>
              <span className="text-xs text-[#9A968E] tabular-nums">
                {telemetry.trajectorySamples.length} telemetry samples
              </span>
            </div>
            <div className="h-52 w-full">
              {telemetry.trajectorySamples.length > 1 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={telemetry.trajectorySamples}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#253142" />
                    <XAxis dataKey="x" stroke="#9A968E" fontSize={11} />
                    <YAxis stroke="#9A968E" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0E141C",
                        border: "1px solid rgba(212,175,55,0.35)",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="y"
                      name="Elevation (px)"
                      stroke="#D4AF37"
                      fill="#D4AF37"
                      fillOpacity={0.22}
                    />
                    <Area
                      type="monotone"
                      dataKey="ke"
                      name="Kinetic Energy"
                      stroke="#62A9C7"
                      fill="#62A9C7"
                      fillOpacity={0.14}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-white/10 text-xs text-[#9A968E]">
                  Launch a projectile to record live parabolic height and kinetic energy samples.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Physical Parameter Controls */}
        <div className="space-y-5 lg:col-span-4">
          <div className="rounded-xl border border-[#D4AF37]/25 bg-[#121923] p-5">
            <h2 className="font-display text-lg font-semibold text-[#E8DCC4]">
              Simulation Parameters
            </h2>

            <div className="mt-4 space-y-3.5 text-xs tabular-nums">
              <div>
                <div className="mb-1 flex justify-between text-[#E8DCC4]">
                  <span>Projectile Type</span>
                </div>
                <select
                  value={projIndex}
                  onChange={(e) => {
                    const idx = Number(e.target.value);
                    setProjIndex(idx);
                    engineRef.current?.selectProjectile(idx);
                  }}
                  className="w-full rounded-md border border-white/15 bg-[#1C2633] px-3 py-2 text-xs text-[#E8DCC4]"
                >
                  {PROJECTILE_SPECS.map((p, i) => (
                    <option key={p.id} value={i}>
                      {p.name} ({p.massKg} kg)
                    </option>
                  ))}
                </select>
              </div>

              {[
                {
                  label: "Launch Angle",
                  value: `${angle}°`,
                  min: 10,
                  max: 80,
                  step: 1,
                  num: angle,
                  onChange: (v: number) => {
                    setAngle(v);
                    engineRef.current?.setAim(v, power);
                  },
                },
                {
                  label: "Initial Velocity (Power)",
                  value: `${power}%`,
                  min: 20,
                  max: 100,
                  step: 1,
                  num: power,
                  onChange: (v: number) => {
                    setPower(v);
                    engineRef.current?.setAim(angle, v);
                  },
                },
                {
                  label: "Gravity Scale (g)",
                  value: `${(config.gravity * 9.81).toFixed(2)} m/s²`,
                  min: 0.25,
                  max: 2.2,
                  step: 0.05,
                  num: config.gravity,
                  onChange: (v: number) => setConfig((c) => ({ ...c, gravity: v })),
                },
                {
                  label: "Projectile Mass Scale",
                  value: `${config.projectileMass.toFixed(2)}×`,
                  min: 0.4,
                  max: 2.5,
                  step: 0.1,
                  num: config.projectileMass,
                  onChange: (v: number) => setConfig((c) => ({ ...c, projectileMass: v })),
                },
                {
                  label: "Surface Friction (μ)",
                  value: config.friction.toFixed(2),
                  min: 0.05,
                  max: 1.0,
                  step: 0.05,
                  num: config.friction,
                  onChange: (v: number) => setConfig((c) => ({ ...c, friction: v })),
                },
                {
                  label: "Air Resistance (Drag)",
                  value: config.airResistance.toFixed(3),
                  min: 0.001,
                  max: 0.05,
                  step: 0.002,
                  num: config.airResistance,
                  onChange: (v: number) => setConfig((c) => ({ ...c, airResistance: v })),
                },
                {
                  label: "Restitution (Bounciness e)",
                  value: config.restitution.toFixed(2),
                  min: 0.05,
                  max: 0.9,
                  step: 0.05,
                  num: config.restitution,
                  onChange: (v: number) => setConfig((c) => ({ ...c, restitution: v })),
                },
                {
                  label: "Material Durability",
                  value: `${config.durabilityMultiplier.toFixed(2)}×`,
                  min: 0.4,
                  max: 2.0,
                  step: 0.1,
                  num: config.durabilityMultiplier,
                  onChange: (v: number) => setConfig((c) => ({ ...c, durabilityMultiplier: v })),
                },
              ].map((ctrl) => (
                <label key={ctrl.label} className="block">
                  <div className="mb-1 flex justify-between">
                    <span className="text-[#9A968E]">{ctrl.label}</span>
                    <span className="font-mono text-[#D4AF37]">{ctrl.value}</span>
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    step={ctrl.step}
                    value={ctrl.num}
                    onChange={(e) => ctrl.onChange(Number(e.target.value))}
                    className="w-full accent-[#D4AF37]"
                  />
                </label>
              ))}

              <label className="mt-2 flex cursor-pointer items-center justify-between rounded-md border border-white/10 bg-[#18212D] px-3 py-2.5">
                <span className="text-[#E8DCC4]">Debug Bounds & Velocity Vectors</span>
                <input
                  type="checkbox"
                  checked={config.showDebug}
                  onChange={(e) => setConfig((c) => ({ ...c, showDebug: e.target.checked }))}
                  className="h-4 w-4 accent-[#D4AF37]"
                />
              </label>
            </div>
          </div>

          {/* Academic Physics Equations Reference */}
          <div className="rounded-xl border border-white/10 bg-[#121923] p-5">
            <h2 className="font-display text-base font-semibold text-[#E8DCC4]">
              Governing Equations
            </h2>
            <div className="mt-3 space-y-2.5 font-mono text-xs text-[#C7BFA9]">
              <p>x(t) = v₀·cos(θ)·t</p>
              <p>y(t) = v₀·sin(θ)·t − ½·g·t²</p>
              <p>Eₖ = ½·m·(vₓ² + vᵧ²)</p>
              <p>J = −(1 + e)·(v_rel · n) / (m₁⁻¹ + m₂⁻¹)</p>
            </div>
          </div>
        </div>
      </div>

      {/* Gemini AI Physics & Siege Art Director Studio */}
      <section className="mt-8 rounded-xl border border-[#D4AF37]/30 bg-[#121923] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#E8DCC4]">
              AI Siege Physics & Art Director
            </h2>
            <p className="mt-1 text-xs text-[#9A968E]">
              Ask instant ballistics/asset questions or trigger deep multi-step structural reasoning grounded in your live Lab parameters.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[#0B0F14] p-1">
            <button
              type="button"
              onClick={() => setAiMode("fast")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                aiMode === "fast"
                  ? "bg-[#D4AF37] text-[#0B0F14]"
                  : "text-[#9A968E] hover:text-[#E8DCC4]"
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              Fast (Flash-Lite)
            </button>
            <button
              type="button"
              onClick={() => setAiMode("deep_carbon")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                aiMode === "deep_carbon"
                  ? "bg-[#D4AF37] text-[#0B0F14]"
                  : "text-[#9A968E] hover:text-[#E8DCC4]"
              }`}
            >
              <Brain className="h-3.5 w-3.5" />
              High Thinking (Carbon)
            </button>
            <button
              type="button"
              onClick={() => setAiMode("deep_hydrogen")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                aiMode === "deep_hydrogen"
                  ? "bg-[#D4AF37] text-[#0B0F14]"
                  : "text-[#9A968E] hover:text-[#E8DCC4]"
              }`}
            >
              <Brain className="h-3.5 w-3.5" />
              High Thinking (Hydrogen)
            </button>
          </div>
        </div>

        <form onSubmit={handleAskDirector} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Ask about optimal siege trajectories, restitution, or material fracture thresholds..."
            className="flex-1 rounded-md border border-white/15 bg-[#0B0F14] px-4 py-2.5 text-sm text-[#E8DCC4] placeholder-[#6F7885] focus:border-[#D4AF37] focus:outline-none"
          />
          <button
            type="submit"
            disabled={aiLoading}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#0B0F14] hover:bg-[#E4C24F] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" />
            {aiLoading ? "Analyzing..." : "Analyze"}
          </button>
        </form>

        {aiError && (
          <div className="mt-4 rounded-lg border border-[#C84B31]/50 bg-[#2A1614] p-3.5 text-xs text-[#F4CFC7]">
            {aiError}
          </div>
        )}

        {aiResponse && (
          <div className="mt-4 rounded-lg border border-white/10 bg-[#0B0F14] p-4">
            {aiMeta && (
              <div className="mb-2 flex items-center gap-2 text-[11px] text-[#9A968E] tabular-nums">
                <span>Model: {aiMeta.model}</span>
                <span aria-hidden="true">·</span>
                <span>Response time: {(aiMeta.latencyMs / 1000).toFixed(2)}s</span>
              </div>
            )}
            <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#E8DCC4]">
              {aiResponse}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
