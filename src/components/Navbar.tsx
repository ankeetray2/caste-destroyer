import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useGameStore } from "../stores/useGameStore";

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { activeAccount } = useGameStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: "/kingdoms", label: "Campaign" },
    { to: "/lab", label: "Physics Lab" },
    { to: "/studio-3d", label: "3D Studio" },
    { to: "/art-bible", label: "Art Bible" },
    { to: "/dashboard", label: "Dashboard" },
  ];

  const handlePrimaryCta = () => {
    setMobileOpen(false);
    if (activeAccount) {
      const unlocked = activeAccount.progress.unlockedLevels;
      const nextId = unlocked[unlocked.length - 1] || "gv-1";
      navigate(`/play/${nextId}`);
    } else {
      navigate("/auth/login");
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#D4AF37]/20 bg-[#0B0F14]/95">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-3.5">
        {/* Zone 1: Single-element display wordmark */}
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-wider text-[#E8DCC4] transition-colors hover:text-[#D4AF37] whitespace-nowrap shrink-0"
        >
          Castle Destroyer
        </Link>

        {/* Zone 2: Five clean single-line text navigation links */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
          {navItems.map((item) => {
            const active =
              location.pathname === item.to ||
              (item.to === "/kingdoms" && location.pathname.startsWith("/kingdoms"));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "border-[#D4AF37] text-[#D4AF37]"
                    : "border-transparent text-[#B8B0A0] hover:border-[#D4AF37]/40 hover:text-[#E8DCC4]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: One primary CTA action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrimaryCta}
            className="hidden rounded-md bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B0F14] transition-colors hover:bg-[#E2C04E] md:inline-flex whitespace-nowrap shrink-0"
          >
            {activeAccount ? "Continue Siege" : "Play Now"}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/15 text-[#E8DCC4] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#111822] px-6 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="py-1.5 text-sm font-medium text-[#E8DCC4] hover:text-[#D4AF37]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/settings"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-sm font-medium text-[#B8B0A0] hover:text-[#D4AF37]"
            >
              Settings
            </Link>
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="mt-2 rounded-md bg-[#D4AF37] px-4 py-2.5 text-center text-sm font-semibold text-[#0B0F14]"
            >
              {activeAccount ? "Continue Siege" : "Play Now"}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
