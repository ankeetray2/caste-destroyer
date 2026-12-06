import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Info, KeyRound, ShieldCheck, UserCheck } from "lucide-react";
import { AVATAR_LIST, HeraldicAvatar } from "../components/HeraldicAvatar";
import { KINGDOM_ENVIRONMENTS } from "../data/siegeData";
import { AvatarId } from "../services/storageService";
import { useGameStore } from "../stores/useGameStore";

type AuthMode = "login" | "register" | "reset";

export const AuthPage: React.FC<{ initialMode?: AuthMode }> = ({ initialMode = "login" }) => {
  const navigate = useNavigate();
  const { activeAccount, loginAccount, registerAccount, loginAsGuest, resetLocalPassword } =
    useGameStore();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [avatarId, setAvatarId] = useState<AvatarId>("knight_gold");
  const [rememberMe, setRememberMe] = useState(true);
  const [transferGuest, setTransferGuest] = useState(Boolean(activeAccount?.isGuest));
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const hasGuestProgress =
    Boolean(activeAccount?.isGuest) && (activeAccount?.progress.history.length ?? 0) > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setBusy(true);

    try {
      if (mode === "login") {
        const res = await loginAccount({ identifier, password, rememberMe });
        if (!res.ok) {
          setError(res.error || "Sign in failed.");
        } else {
          navigate("/dashboard");
        }
      } else if (mode === "register") {
        if (password !== confirmPassword) {
          setError("Passwords do not match.");
          return;
        }
        const res = await registerAccount({
          username,
          email,
          password,
          avatarId,
          transferGuestProgress: hasGuestProgress && transferGuest,
        });
        if (!res.ok) {
          setError(res.error || "Registration failed.");
        } else {
          navigate("/dashboard");
        }
      } else {
        if (password !== confirmPassword) {
          setError("New passwords do not match.");
          return;
        }
        const res = await resetLocalPassword({ identifier, newPassword: password });
        if (!res.ok) {
          setError(res.error || "Reset failed.");
        } else {
          setSuccess("Local password verifier updated. You can now sign in.");
          setMode("login");
          setPassword("");
          setConfirmPassword("");
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGuestPlay = () => {
    loginAsGuest();
    navigate("/dashboard");
  };

  return (
    <div className="relative flex min-h-[calc(100vh-61px)] items-center justify-center overflow-hidden bg-[#0B0F14] px-4 py-12">
      {/* Medieval Gothic Interior / Moonlit Ruins Backdrop */}
      <img
        src={KINGDOM_ENVIRONMENTS[1].imageUrl}
        alt="Moonlit medieval stone hall"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover opacity-40"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F14]/70 via-[#0B0F14]/82 to-[#0B0F14]/95" />

      <div className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[#10161F]/95 shadow-2xl lg:grid-cols-12">
        {/* Left Atmospheric Column */}
        <div className="flex flex-col justify-between border-b border-white/10 p-8 lg:col-span-5 lg:border-r lg:border-b-0">
          <div>
            <p className="text-xs font-semibold tracking-widest text-[#D4AF37]">
              CASTLE DESTROYER · COMMANDER ARCHIVE
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold text-[#E8DCC4]">
              Enter the Siege Chronicles
            </h1>
            <p className="mt-3 text-xs leading-relaxed text-[#B8B0A0]">
              Maintain independent local player profiles with saved kingdom unlocks, 3-star best
              scores, achievements, and audio/graphics preferences across browser sessions.
            </p>
          </div>

          <div className="mt-8 space-y-3 rounded-lg border border-[#D4AF37]/25 bg-[#0B0F14]/85 p-4 text-xs text-[#B8B0A0]">
            <div className="flex items-center gap-2 font-semibold text-[#D4AF37]">
              <Info className="h-4 w-4 shrink-0" />
              <span>Local Demonstration Authentication</span>
            </div>
            <p className="leading-relaxed">
              Accounts are stored locally in your browser via LocalStorage using salted{" "}
              <span className="font-mono text-[#E8DCC4]">PBKDF2-SHA256</span> Web Crypto
              verifiers (never plaintext). This is a frontend-only demonstration system and not
              production server-side authentication.
            </p>
          </div>
        </div>

        {/* Right Interactive Form Column */}
        <div className="p-8 lg:col-span-7">
          {/* Mode Switcher Tabs */}
          <div className="flex items-center gap-1 rounded-lg bg-[#0B0F14] p-1">
            {(
              [
                ["login", "Sign In"],
                ["register", "Register"],
                ["reset", "Local Reset"],
              ] as Array<[AuthMode, string]>
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError(null);
                  setSuccess(null);
                }}
                className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors ${
                  mode === m
                    ? "bg-[#D4AF37] text-[#0B0F14]"
                    : "text-[#9A968E] hover:text-[#E8DCC4]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-[#C84B31]/50 bg-[#2A1614] px-4 py-3 text-xs text-[#F5D0C7]">
              {error}
            </div>
          )}
          {success && (
            <div className="mt-4 rounded-lg border border-[#D4AF37]/40 bg-[#1F291E] px-4 py-3 text-xs text-[#D8F0D2]">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "register" ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs">
                    <span className="text-[#B8B0A0]">Commander Username</span>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="SirAldric"
                      className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B0F14] px-3.5 py-2.5 text-sm text-[#E8DCC4] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs">
                    <span className="text-[#B8B0A0]">Email Address</span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="commander@kingdom.local"
                      className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B0F14] px-3.5 py-2.5 text-sm text-[#E8DCC4] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </label>
                </div>

                <div>
                  <span className="block text-xs text-[#B8B0A0]">Select Knight Avatar</span>
                  <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {AVATAR_LIST.map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setAvatarId(av.id)}
                        className={`flex flex-col items-center rounded-lg border p-2 transition-colors ${
                          avatarId === av.id
                            ? "border-[#D4AF37] bg-[#1C2633]"
                            : "border-white/10 bg-[#0B0F14] hover:border-white/25"
                        }`}
                      >
                        <HeraldicAvatar avatarId={av.id} size={40} />
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <label className="block text-xs">
                <span className="text-[#B8B0A0]">Username or Email</span>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter local username or email"
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B0F14] px-3.5 py-2.5 text-sm text-[#E8DCC4] focus:border-[#D4AF37] focus:outline-none"
                />
              </label>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs">
                <span className="text-[#B8B0A0]">
                  {mode === "reset" ? "New Local Password" : "Password"}
                </span>
                <div className="relative mt-1.5">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    className="w-full rounded-md border border-white/15 bg-[#0B0F14] py-2.5 pr-10 pl-3.5 text-sm text-[#E8DCC4] focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#9A968E] hover:text-[#E8DCC4]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              {(mode === "register" || mode === "reset") && (
                <label className="block text-xs">
                  <span className="text-[#B8B0A0]">Confirm Password</span>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0B0F14] px-3.5 py-2.5 text-sm text-[#E8DCC4] focus:border-[#D4AF37] focus:outline-none"
                  />
                </label>
              )}
            </div>

            {mode === "login" && (
              <label className="flex items-center gap-2 text-xs text-[#B8B0A0]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 accent-[#D4AF37]"
                />
                Remember session on this browser
              </label>
            )}

            {mode === "register" && hasGuestProgress && (
              <label className="flex items-center gap-2 rounded-lg border border-[#D4AF37]/30 bg-[#18212D] p-3 text-xs text-[#E8DCC4]">
                <input
                  type="checkbox"
                  checked={transferGuest}
                  onChange={(e) => setTransferGuest(e.target.checked)}
                  className="h-4 w-4 accent-[#D4AF37]"
                />
                Transfer current Guest Mode progress ({activeAccount?.progress.completedLevels.length}{" "}
                completed levels) into this new local account
              </label>
            )}

            {mode === "reset" && (
              <p className="text-xs text-[#9A968E]">
                Local Account Reset updates the salted PBKDF2 password verifier stored in this
                browser directly. No email is sent.
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0B0F14] transition-colors hover:bg-[#E4C24F] disabled:opacity-50"
            >
              {mode === "login" ? (
                <UserCheck className="h-4 w-4" />
              ) : mode === "register" ? (
                <ShieldCheck className="h-4 w-4" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              {busy
                ? "Deriving PBKDF2 Verifier..."
                : mode === "login"
                  ? "Sign In"
                  : mode === "register"
                    ? "Create Local Account"
                    : "Update Local Password"}
            </button>
          </form>

          <div className="mt-6 border-t border-white/10 pt-5 text-center">
            <p className="text-xs text-[#9A968E]">
              Want to test the physics campaign immediately without registering?
            </p>
            <button
              type="button"
              onClick={handleGuestPlay}
              className="mt-3 w-full rounded-md border border-white/15 bg-[#1C2633] px-4 py-2.5 text-xs font-semibold text-[#E8DCC4] transition-colors hover:border-[#D4AF37]"
            >
              Continue in Guest Mode
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
