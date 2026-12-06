import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, Box, Compass, Crosshair, FlaskConical, Shield } from "lucide-react";
import { KINGDOM_ENVIRONMENTS } from "../data/siegeData";
import { useGameStore } from "../stores/useGameStore";

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeAccount, loginAsGuest } = useGameStore();

  const handlePlayNow = () => {
    if (!activeAccount) {
      loginAsGuest();
    }
    const unlocked = useGameStore.getState().activeAccount?.progress.unlockedLevels || ["gv-1"];
    navigate(`/play/${unlocked[unlocked.length - 1] || "gv-1"}`);
  };

  return (
    <div className="bg-[#0B0F14] text-[#E8DCC4]">
      {/* Full-Bleed Cinematic Hero */}
      <section className="relative overflow-hidden border-b border-[#D4AF37]/20">
        <div className="absolute inset-0">
          <img
            src={KINGDOM_ENVIRONMENTS[5].imageUrl}
            alt="Royal medieval fortress citadel bathed in golden sunlight"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F14] via-[#0B0F14]/82 to-[#0B0F14]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F14] via-transparent to-[#0B0F14]/40" />
        </div>

        <div className="relative mx-auto max-w-[1360px] px-6 py-24 md:py-32">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.2em] text-[#D4AF37]">
              MATTER.JS RIGID-BODY PHYSICS · THREE.JS 3D SIEGE STUDIO · 30 CAMPAIGN FORTRESSES
            </p>
            <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-[#E8DCC4] sm:text-5xl lg:text-6xl">
              Castle Destroyer: The Siege Chronicles
            </h1>
            <p className="mt-4 text-lg font-medium text-[#D4AF37]">
              Master the Physics. Destroy the Fortress. Conquer the Kingdom.
            </p>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#CFC7B6]">
              Command medieval catapults, counterweight trebuchets, and siege slingshots across
              six illustrated kingdoms. Calculate parabolic arcs, exploit material fracture
              thresholds, and trigger chain-reaction collapses powered by real rigid-body physics.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handlePlayNow}
                className="inline-flex items-center gap-2 rounded-md bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#0B0F14] transition-colors hover:bg-[#E4C24F]"
              >
                <Crosshair className="h-4 w-4" />
                {activeAccount ? "Continue Adventure" : "Play Now"}
              </button>
              {!activeAccount ? (
                <>
                  <Link
                    to="/auth/login"
                    className="rounded-md border border-[#D4AF37]/40 bg-[#121923]/90 px-5 py-3 text-sm font-medium text-[#E8DCC4] transition-colors hover:border-[#D4AF37]"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/auth/register"
                    className="rounded-md border border-white/15 bg-[#121923]/80 px-5 py-3 text-sm font-medium text-[#E8DCC4] transition-colors hover:border-white/40"
                  >
                    Create Account
                  </Link>
                </>
              ) : (
                <Link
                  to="/dashboard"
                  className="rounded-md border border-[#D4AF37]/40 bg-[#121923]/90 px-5 py-3 text-sm font-medium text-[#E8DCC4] transition-colors hover:border-[#D4AF37]"
                >
                  Open Dashboard
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Core Pillars & Interactive Destinations */}
      <section className="mx-auto max-w-[1360px] px-6 py-16">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Compass,
              title: "30 Siege Levels",
              meta: "6 Kingdoms · 5 Fortresses Each",
              desc: "Progress from timber meadow watchtowers to plated volcanic iron bastions and the Imperial Citadel.",
              to: "/kingdoms",
              cta: "Explore Kingdoms",
            },
            {
              icon: FlaskConical,
              title: "Physics Laboratory",
              meta: "Live Telemetry · Recharts · AI Director",
              desc: "Adjust gravity, mass, drag, and restitution in real time with debug bounds, velocity vectors, and kinetic graphs.",
              to: "/lab",
              cta: "Launch Lab",
            },
            {
              icon: Box,
              title: "3D Siege Studio",
              meta: "Three.js PBR · Exploded Assembly",
              desc: "Orbit composite 3D launchers and modular castles, test exploded assembly, and fire live 3D projectiles.",
              to: "/studio-3d",
              cta: "Open 3D Studio",
            },
            {
              icon: BookOpen,
              title: "Art Direction Bible",
              meta: "6 Parallax Worlds · 7 Materials · Manifest",
              desc: "Inspect procedural 3-stage damage textures, color tokens, parallax specs, and export the CSV asset manifest.",
              to: "/art-bible",
              cta: "Inspect Bible",
            },
          ].map((card) => (
            <Link
              key={card.title}
              to={card.to}
              className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#121923] p-6 transition-colors hover:border-[#D4AF37]/50"
            >
              <div>
                <card.icon className="h-6 w-6 text-[#D4AF37]" />
                <p className="mt-4 text-xs text-[#9A968E]">{card.meta}</p>
                <h2 className="mt-1 font-display text-lg font-bold text-[#E8DCC4]">
                  {card.title}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#B8B0A0]">{card.desc}</p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37] group-hover:translate-x-0.5 transition-transform">
                {card.cta}
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Six Medieval Kingdoms Showcase */}
      <section className="border-t border-white/10 bg-[#0E141C] py-16">
        <div className="mx-auto max-w-[1360px] px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#D4AF37]">Six Illustrated Realms</p>
              <h2 className="mt-1 font-display text-3xl font-bold text-[#E8DCC4]">
                Campaign Kingdoms
              </h2>
            </div>
            <Link
              to="/kingdoms"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#D4AF37] hover:underline"
            >
              View World Map
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {KINGDOM_ENVIRONMENTS.map((k, idx) => (
              <Link
                key={k.id}
                to={`/kingdoms/${k.id}`}
                className="group overflow-hidden rounded-xl border border-white/10 bg-[#121923] transition-colors hover:border-[#D4AF37]/50"
              >
                <div className="relative aspect-video overflow-hidden">
                  <img
                    src={k.imageUrl}
                    alt={`${k.name} landscape`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F14] via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4">
                    <p className="text-[11px] font-medium text-[#D4AF37]">
                      Kingdom {idx + 1} · 5 Fortresses
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#E8DCC4]">{k.name}</h3>
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-xs leading-relaxed text-[#B8B0A0]">{k.atmosphere}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Physics & How to Play Section */}
      <section className="mx-auto max-w-[1360px] px-6 py-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-[#D4AF37]">Academic Simulation Engine</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#E8DCC4]">
              Real Physics Beneath Every Siege
            </h2>
            <div className="mt-6 space-y-5 text-sm text-[#B8B0A0]">
              <div>
                <h3 className="font-display text-base font-semibold text-[#E8DCC4]">
                  01. Projectile Kinematics & Air Resistance
                </h3>
                <p className="mt-1 text-xs leading-relaxed">
                  Launch angle, initial velocity, gravity, and per-projectile drag govern every arc.
                  The dotted preview integrates the exact fixed-timestep equations used by Matter.js.
                </p>
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-[#E8DCC4]">
                  02. Impulse-Based Collision Detection
                </h3>
                <p className="mt-1 text-xs leading-relaxed">
                  Impact damage is derived from relative velocity and reduced mass rather than
                  arbitrary hits, preventing false damage from resting weight while rewarding direct strikes.
                </p>
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-[#E8DCC4]">
                  03. Multi-Stage Destructible Structures
                </h3>
                <p className="mt-1 text-xs leading-relaxed">
                  Wood, Stone, Red Brick, Metal, Ice, Glass, and Magical Crystal shift through three
                  procedural fracture stages before shattering and triggering realistic gravity collapses.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#D4AF37]/25 bg-[#121923] p-6">
            <div className="flex items-center gap-2 text-[#D4AF37]">
              <Shield className="h-5 w-5" />
              <h2 className="font-display text-xl font-bold text-[#E8DCC4]">How to Play</h2>
            </div>
            <ol className="mt-5 space-y-4 text-xs leading-relaxed text-[#B8B0A0]">
              <li>
                <strong className="text-[#E8DCC4]">1. Select Your Projectile:</strong> Choose
                between Stone, Heavy Iron, Fireball, Ice Ball, Arcane Orb, and Lightning Orb to
                match fortress materials (keys 1–6).
              </li>
              <li>
                <strong className="text-[#E8DCC4]">2. Aim & Modulate Power:</strong> Pull back
                directly on the launcher with mouse or touch, or use the Angle / Power sliders and
                keyboard arrow keys.
              </li>
              <li>
                <strong className="text-[#E8DCC4]">3. Target Load-Bearing Pillars:</strong> Topple
                foundation columns to trigger devastating gravity chain reactions and earn 3 stars
                at 95% destruction.
              </li>
              <li>
                <strong className="text-[#E8DCC4]">4. Save & Compare Locally:</strong> All 30
                levels, stars, achievements, and settings persist automatically in your browser.
              </li>
            </ol>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handlePlayNow}
                className="rounded-md bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#0B0F14] hover:bg-[#E4C24F]"
              >
                Start Level 1
              </button>
              <Link
                to="/lab"
                className="rounded-md border border-white/15 bg-[#1C2633] px-4 py-2.5 text-xs font-medium text-[#E8DCC4] hover:border-[#D4AF37]"
              >
                Try Physics Lab
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="border-t border-white/10 bg-[#080B0F] py-8">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 text-xs text-[#9A968E]">
          <span className="font-display text-sm font-semibold text-[#E8DCC4]">
            Castle Destroyer: The Siege Chronicles
          </span>
          <div className="flex flex-wrap gap-6">
            <Link to="/kingdoms" className="hover:text-[#D4AF37]">Campaign</Link>
            <Link to="/lab" className="hover:text-[#D4AF37]">Physics Lab</Link>
            <Link to="/studio-3d" className="hover:text-[#D4AF37]">3D Studio</Link>
            <Link to="/art-bible" className="hover:text-[#D4AF37]">Art Bible</Link>
            <Link to="/settings" className="hover:text-[#D4AF37]">Settings</Link>
          </div>
          <span>Matter.js · Three.js · Local Browser Persistence</span>
        </div>
      </footer>
    </div>
  );
};
