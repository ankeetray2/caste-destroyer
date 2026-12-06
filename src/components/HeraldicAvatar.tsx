import React from "react";
import { AvatarId } from "../services/storageService";

interface Props {
  avatarId: AvatarId;
  size?: number;
  className?: string;
}

const AVATAR_THEMES: Record<
  AvatarId,
  { label: string; bg: string; shield: string; crest: string; helm: string }
> = {
  knight_gold: { label: "Gilded Knight", bg: "#1B2430", shield: "#D4AF37", crest: "#8B4513", helm: "#E8DCC4" },
  warden_iron: { label: "Iron Warden", bg: "#1A2029", shield: "#9AA5B1", crest: "#3B4A5A", helm: "#CBD5E1" },
  mage_sapphire: { label: "Arcane Scholar", bg: "#142236", shield: "#5FA8D3", crest: "#2A5885", helm: "#DCEEFB" },
  ranger_emerald: { label: "Valley Ranger", bg: "#15261F", shield: "#6BA368", crest: "#2F5C3B", helm: "#DDECD9" },
  paladin_crimson: { label: "Ember Paladin", bg: "#291818", shield: "#D65A38", crest: "#7D2A1A", helm: "#F3DFD6" },
  lord_obsidian: { label: "Siege Sovereign", bg: "#18181D", shield: "#C9A45C", crest: "#343540", helm: "#D8D3C8" },
};

export const AVATAR_LIST: Array<{ id: AvatarId; label: string }> = (
  Object.keys(AVATAR_THEMES) as AvatarId[]
).map((id) => ({ id, label: AVATAR_THEMES[id].label }));

export const HeraldicAvatar: React.FC<Props> = ({ avatarId, size = 44, className = "" }) => {
  const theme = AVATAR_THEMES[avatarId] || AVATAR_THEMES.knight_gold;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 ${className}`}
      aria-label={theme.label}
    >
      <rect x="2" y="2" width="60" height="60" rx="10" fill={theme.bg} stroke={theme.shield} strokeWidth="2.5" />
      {/* Heraldic Shield Silhouette */}
      <path
        d="M16 14 H48 V34 C48 45 39 52 32 55 C25 52 16 45 16 34 Z"
        fill={theme.crest}
        stroke={theme.shield}
        strokeWidth="2"
      />
      {/* Knight Visor Helmet */}
      <path
        d="M23 23 C23 17 41 17 41 23 L42 35 L32 42 L22 35 Z"
        fill={theme.helm}
        stroke="#0B0F14"
        strokeWidth="1.5"
      />
      {/* Visor slit & center ridge */}
      <path d="M25 28 H39" stroke="#0B0F14" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M32 20 V40" stroke="#0B0F14" strokeWidth="1.5" opacity="0.6" />
      {/* Crown Plume */}
      <path d="M26 16 L32 10 L38 16 Z" fill={theme.shield} />
    </svg>
  );
};
