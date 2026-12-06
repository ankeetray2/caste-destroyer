import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Layers, Search } from "lucide-react";
import {
  ASSET_MANIFEST,
  CASTLE_COMPONENTS,
  COLOR_PALETTE,
  DESTRUCTIBLE_MATERIALS,
  KINGDOM_ENVIRONMENTS,
  LAUNCHER_SPECS,
  MaterialId,
  PROJECTILE_SPECS,
  VFX_SPECS,
} from "../data/siegeData";
import { DamageStage, renderMaterialCanvas } from "../three/proceduralTextures";

const MaterialCanvasTile: React.FC<{ materialId: MaterialId; stage: DamageStage }> = ({
  materialId,
  stage,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (ref.current) renderMaterialCanvas(ref.current, materialId, stage);
  }, [materialId, stage]);
  return (
    <canvas
      ref={ref}
      width={180}
      height={120}
      className="h-24 w-full rounded-md border border-white/15 object-cover"
    />
  );
};

export const ArtBiblePage: React.FC = () => {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [selectedEnvId, setSelectedEnvId] = useState(KINGDOM_ENVIRONMENTS[0].id);
  const [parallaxPan, setParallaxPan] = useState(0);
  const [damageStage, setDamageStage] = useState<DamageStage>(0);
  const [manifestQuery, setManifestQuery] = useState("");
  const [manifestCat, setManifestCat] = useState<string>("All");

  const activeEnv =
    KINGDOM_ENVIRONMENTS.find((k) => k.id === selectedEnvId) || KINGDOM_ENVIRONMENTS[0];

  const categories = [
    "All",
    "Environments",
    "Destructible Walls",
    "Castle Modules",
    "Launchers",
    "Projectiles",
    "Characters & Badges",
    "Visual Effects",
    "UI Elements",
  ];

  const filteredManifest = ASSET_MANIFEST.filter((row) => {
    const matchCat = manifestCat === "All" || row.category === manifestCat;
    const q = manifestQuery.trim().toLowerCase();
    const matchQ =
      !q ||
      row.assetName.toLowerCase().includes(q) ||
      row.fileName.toLowerCase().includes(q) ||
      row.usage.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1500);
  };

  const handleExportCsv = () => {
    const headers = [
      "Asset Name",
      "File Name",
      "Category",
      "Resolution",
      "File Format",
      "Intended Usage",
      "Source Method",
      "License",
    ];
    const rows = filteredManifest.map((r) =>
      [r.assetName, r.fileName, r.category, r.resolution, r.format, r.usage, r.sourceMethod, r.license]
        .map((v) => `"${v.replace(/"/g, '""')}"`)
        .join(","),
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "castle_destroyer_asset_manifest.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-14 px-6 py-10">
      {/* Header */}
      <section className="border-b border-[#D4AF37]/20 pb-8">
        <p className="text-xs font-medium text-[#D4AF37]">
          Visual Direction · Environment Parallax · Modular Physics Assets · Production Manifest
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold text-[#E8DCC4]">
          Castle Destroyer Art Direction Bible
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#B8B0A0]">
          Semi-realistic stylized medieval fantasy crafted for fixed side-view 2.5D physics
          destruction. Every kingdom environment maintains an unobstructed bottom 20% flat
          gameplay platform, while all fortress modules, launchers, and destructible blocks operate
          as independent rigid physics bodies.
        </p>
      </section>

      {/* 1. Color Palette & Typography */}
      <section>
        <h2 className="font-display text-2xl font-bold text-[#E8DCC4]">
          01. Color Palette & Typography System
        </h2>
        <p className="mt-1.5 text-sm text-[#9A968E]">
          Disciplined 60-30-10 dark charcoal and antique gold visual system with WCAG AA parchment contrast.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COLOR_PALETTE.map((swatch) => (
            <button
              key={swatch.hex}
              type="button"
              onClick={() => handleCopyHex(swatch.hex)}
              className="group rounded-lg border border-white/10 bg-[#121923] p-4 text-left transition-colors hover:border-[#D4AF37]/60"
            >
              <div
                className="h-16 w-full rounded-md border border-white/15"
                style={{ backgroundColor: swatch.hex }}
              />
              <div className="mt-3 flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-[#E8DCC4]">
                  {swatch.name}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-[#D4AF37]">
                  {copiedHex === swatch.hex ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {swatch.hex}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#9A968E]">
                {swatch.allocation} · {swatch.role}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#B8B0A0]">{swatch.usage}</p>
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          <div className="rounded-lg border border-white/10 bg-[#121923] p-5">
            <p className="text-xs text-[#D4AF37]">Display Headings · Cinzel</p>
            <p className="mt-2 font-display text-2xl font-bold text-[#E8DCC4]">
              The Siege Chronicles
            </p>
            <p className="mt-2 text-xs text-[#9A968E]">
              Used exclusively for kingdom banners, page titles, and victory medallions.
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#121923] p-5">
            <p className="text-xs text-[#D4AF37]">Interface Copy · Plus Jakarta Sans</p>
            <p className="mt-2 text-lg font-medium text-[#E8DCC4]">
              Master the Physics. Destroy the Fortress.
            </p>
            <p className="mt-2 text-xs text-[#9A968E]">
              Clean geometric legibility for HUD controls, forms, and academic explanations.
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#121923] p-5">
            <p className="text-xs text-[#D4AF37]">Telemetry & Formulas · JetBrains Mono</p>
            <p className="mt-2 font-mono text-lg text-[#E8DCC4] tabular-nums">
              v₀ = 28.4 m/s · θ = 42°
            </p>
            <p className="mt-2 text-xs text-[#9A968E]">
              Tabular numerals guarantee zero layout jitter in live scoreboards and Physics Lab readouts.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Six High-Resolution Parallax Environments */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#E8DCC4]">
              02. Six Parallax Kingdom Environments
            </h2>
            <p className="mt-1 text-sm text-[#9A968E]">
              Original 16:9 painterly backdrops structured into 6 depth layers with a flat bottom-20% siege ground.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {KINGDOM_ENVIRONMENTS.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setSelectedEnvId(k.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedEnvId === k.id
                    ? "bg-[#D4AF37] text-[#0B0F14]"
                    : "bg-[#1C2633] text-[#E8DCC4] hover:bg-[#263447]"
                }`}
              >
                {k.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-xl border border-[#D4AF37]/30 bg-[#090D12]">
              <img
                src={activeEnv.imageUrl}
                alt={`${activeEnv.name} medieval fantasy environment`}
                referrerPolicy="no-referrer"
                className="aspect-video w-full object-cover transition-transform duration-150"
                style={{ transform: `scale(1.08) translateX(${parallaxPan * -2.8}%)` }}
              />
              {/* Bottom 20% Gameplay Platform Indicator Band */}
              <div
                className="absolute right-0 bottom-0 left-0 flex h-[20%] items-center justify-between border-t-2 border-[#D4AF37]/70 px-5"
                style={{
                  background: `linear-gradient(to bottom, ${activeEnv.groundHex}CC, #0B0F14EE)`,
                }}
              >
                <span className="font-display text-xs font-semibold text-[#E8DCC4]">
                  Flat 20% Gameplay Platform · Launcher Left / Castle Right
                </span>
                <span className="font-mono text-xs text-[#D4AF37]">3840 × 2160 Master</span>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-[#121923] px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-[#9A968E]">
                <Layers className="h-4 w-4 text-[#D4AF37]" />
                <span>Parallax Camera Pan Preview</span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={parallaxPan}
                onChange={(e) => setParallaxPan(Number(e.target.value))}
                className="w-48 accent-[#D4AF37]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#121923] p-5 lg:col-span-5">
            <h3 className="font-display text-lg font-bold text-[#E8DCC4]">{activeEnv.name}</h3>
            <p className="mt-1 text-xs text-[#D4AF37]">{activeEnv.lightingDirection}</p>
            <p className="mt-2 text-xs leading-relaxed text-[#B8B0A0]">{activeEnv.atmosphere}</p>

            <div className="mt-4 divide-y divide-white/10">
              {activeEnv.parallaxLayers.map((layer) => (
                <div key={layer.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between font-medium text-[#E8DCC4]">
                    <span>{layer.label}</span>
                    <span className="font-mono text-[#D4AF37] tabular-nums">
                      {layer.scrollFactor.toFixed(2)}× · {layer.resolution}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[#9A968E]">{layer.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Seven Destructible Wall Materials + Damage State Inspector */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#E8DCC4]">
              03. Seven Destructible Wall Materials
            </h2>
            <p className="mt-1 text-sm text-[#9A968E]">
              Live procedural PBR canvas textures synced dynamically to Matter.js block health thresholds.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-[#121923] p-1">
            {(
              [
                [0, "Normal (100%)"],
                [1, "Slightly Damaged (65%)"],
                [2, "Heavily Damaged (30%)"],
              ] as Array<[DamageStage, string]>
            ).map(([stageVal, label]) => (
              <button
                key={stageVal}
                type="button"
                onClick={() => setDamageStage(stageVal)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  damageStage === stageVal
                    ? "bg-[#D4AF37] text-[#0B0F14]"
                    : "text-[#9A968E] hover:text-[#E8DCC4]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DESTRUCTIBLE_MATERIALS.map((mat) => (
            <div key={mat.id} className="rounded-xl border border-white/10 bg-[#121923] p-4">
              <MaterialCanvasTile materialId={mat.id} stage={damageStage} />
              <div className="mt-3 flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#E8DCC4]">{mat.name}</h3>
                <span className="font-mono text-xs text-[#D4AF37] tabular-nums">
                  {mat.durability} HP
                </span>
              </div>
              <p className="mt-1 text-xs text-[#9A968E] tabular-nums">
                {mat.massDensity} kg/m³ · μ={mat.friction} · e={mat.restitution}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#B8B0A0]">
                {damageStage === 0
                  ? mat.normalNote
                  : damageStage === 1
                    ? mat.slightlyDamagedNote
                    : mat.heavilyDamagedNote}
              </p>
              <p className="mt-2 text-[11px] text-[#D4AF37]">Weakness: {mat.weakAgainst}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Modular Castle Components, Launchers, Projectiles & VFX */}
      <section className="grid gap-8 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#121923] p-6">
          <h2 className="font-display text-xl font-bold text-[#E8DCC4]">
            04. Modular Castle Components (10 Pieces)
          </h2>
          <div className="mt-4 divide-y divide-white/10">
            {CASTLE_COMPONENTS.map((comp) => (
              <div key={comp.id} className="py-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#E8DCC4]">{comp.name}</span>
                  <span className="font-mono text-[#D4AF37] tabular-nums">
                    {comp.dimensions} · {comp.bodyType}
                  </span>
                </div>
                <p className="mt-1 text-[#9A968E]">{comp.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-white/10 bg-[#121923] p-6">
            <h2 className="font-display text-xl font-bold text-[#E8DCC4]">
              05. Three Animated Medieval Launchers
            </h2>
            <div className="mt-4 space-y-4">
              {LAUNCHER_SPECS.map((l) => (
                <div key={l.id} className="border-b border-white/10 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-[#E8DCC4]">{l.name}</h3>
                    <span className="font-mono text-xs text-[#D4AF37] tabular-nums">
                      {l.velocityRange} · {l.optimalAngle}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#B8B0A0]">{l.physicsProfile}</p>
                  <p className="mt-1 text-[11px] text-[#9A968E]">
                    Base: {l.basePart} Arm: {l.armPart}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#121923] p-6">
            <h2 className="font-display text-xl font-bold text-[#E8DCC4]">
              06. Six Original Projectiles & Nine VFX Sprites
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {PROJECTILE_SPECS.map((p) => (
                <div key={p.id} className="rounded-lg border border-white/10 bg-[#0E141C] p-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-white/25"
                      style={{ backgroundColor: p.colorHex }}
                    />
                    <span className="font-semibold text-[#E8DCC4]">{p.name}</span>
                  </div>
                  <p className="mt-1 text-[#9A968E] tabular-nums">
                    {p.massKg} kg · Drag {p.drag} · {p.bestAgainst}
                  </p>
                  <p className="mt-1 text-[#B8B0A0]">{p.specialAbility}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-white/10 pt-3 text-xs text-[#9A968E]">
              {VFX_SPECS.map((v) => (
                <span key={v.id}>
                  <strong className="text-[#E8DCC4]">{v.name}</strong> ({v.particleCount})
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Organized Asset Manifest */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#E8DCC4]">
              07. Production Asset Manifest
            </h2>
            <p className="mt-1 text-sm text-[#9A968E]">
              Complete catalog of original studio artwork, procedural textures, resolution targets, and licensing.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D4AF37]/40 bg-[#1C2633] px-4 py-2 text-xs font-medium text-[#E8DCC4] hover:border-[#D4AF37]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setManifestCat(cat)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  manifestCat === cat
                    ? "bg-[#D4AF37] text-[#0B0F14]"
                    : "bg-[#121923] text-[#9A968E] hover:text-[#E8DCC4]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9A968E]" />
            <input
              type="text"
              value={manifestQuery}
              onChange={(e) => setManifestQuery(e.target.value)}
              placeholder="Filter assets..."
              className="rounded-md border border-white/15 bg-[#121923] py-1.5 pr-3 pl-8 text-xs text-[#E8DCC4] placeholder-[#6F7885] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-white/10 bg-[#121923]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-[#0E141C] text-[#D4AF37]">
              <tr>
                <th className="px-4 py-3 font-semibold">Asset Name</th>
                <th className="px-4 py-3 font-semibold">File Name</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Resolution</th>
                <th className="px-4 py-3 font-semibold">Format</th>
                <th className="px-4 py-3 font-semibold">Intended Usage</th>
                <th className="px-4 py-3 font-semibold">Source & License</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 tabular-nums">
              {filteredManifest.map((row) => (
                <tr key={row.fileName} className="hover:bg-[#192330]">
                  <td className="px-4 py-3 font-medium text-[#E8DCC4]">{row.assetName}</td>
                  <td className="px-4 py-3 font-mono text-[#B8B0A0]">{row.fileName}</td>
                  <td className="px-4 py-3 text-[#9A968E]">{row.category}</td>
                  <td className="px-4 py-3 font-mono text-[#E8DCC4]">{row.resolution}</td>
                  <td className="px-4 py-3 text-[#9A968E]">{row.format}</td>
                  <td className="px-4 py-3 text-[#B8B0A0]">{row.usage}</td>
                  <td className="px-4 py-3 text-[#9A968E]">
                    {row.sourceMethod} · {row.license}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
