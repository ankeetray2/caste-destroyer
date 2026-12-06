import React, { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { X } from "lucide-react";
import { Navbar } from "./components/Navbar";
import { ArtBiblePage } from "./pages/ArtBiblePage";
import { AuthPage } from "./pages/AuthPage";
import { DashboardPage } from "./pages/DashboardPage";
import { GameplayPage } from "./pages/GameplayPage";
import { KingdomsPage } from "./pages/KingdomsPage";
import { LevelSelectPage } from "./pages/LevelSelectPage";
import { LandingPage } from "./pages/LandingPage";
import { PhysicsLabPage } from "./pages/PhysicsLabPage";
import { SettingsPage } from "./pages/SettingsPage";
import { Studio3DPage } from "./pages/Studio3DPage";
import { useGameStore } from "./stores/useGameStore";
import { siegeAudio } from "./three/siegeAudio";

export default function App() {
  const { activeAccount, notification, clearNotification } = useGameStore();

  useEffect(() => {
    if (activeAccount?.settings) {
      siegeAudio.applySettings(activeAccount.settings);
    }
  }, [activeAccount]);

  useEffect(() => {
    if (!notification) return;
    const t = window.setTimeout(() => clearNotification(), 4200);
    return () => window.clearTimeout(t);
  }, [notification, clearNotification]);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#0B0F14] text-[#E8DCC4]">
        <Navbar />

        {notification && (
          <div className="fixed right-4 bottom-4 z-50 flex max-w-md items-center justify-between gap-3 rounded-lg border border-[#D4AF37]/45 bg-[#121923] px-4 py-3 text-xs text-[#E8DCC4] shadow-2xl">
            <span>{notification.text}</span>
            <button
              type="button"
              onClick={clearNotification}
              aria-label="Dismiss notification"
              className="text-[#9A968E] hover:text-[#E8DCC4]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <main>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth/login" element={<AuthPage initialMode="login" />} />
            <Route path="/auth/register" element={<AuthPage initialMode="register" />} />
            <Route path="/auth/reset" element={<AuthPage initialMode="reset" />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/kingdoms" element={<KingdomsPage />} />
            <Route path="/kingdoms/:kingdomId" element={<LevelSelectPage />} />
            <Route path="/play/:levelId" element={<GameplayPage />} />
            <Route path="/lab" element={<PhysicsLabPage />} />
            <Route path="/studio-3d" element={<Studio3DPage />} />
            <Route path="/art-bible" element={<ArtBiblePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
