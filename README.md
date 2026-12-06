# Castle Destroyer: The Siege Chronicles

**Master the Physics. Destroy the Fortress. Conquer the Kingdom.**

Castle Destroyer: The Siege Chronicles is a 2.5D/3D medieval fantasy physics destruction game, educational Physics Laboratory, Three.js 3D Siege Asset Studio, and complete Art Direction Bible.

## Key Features

- **Real Rigid-Body Physics (`Matter.js`)**: Fixed-timestep simulation (`1/60s`) with sleeping stability, impulse-momentum collision damage, air friction, wind forces, gravity chain reactions, and 6 distinct projectile types.
- **30 Playable Campaign Levels Across 6 Kingdoms**: Green Valley, Dark Forest, Desert Kingdom, Frozen Kingdom, Volcanic Kingdom, and Royal Kingdom — each with original 16:9 panoramic artwork, custom modular castle blueprints, 3-star scoring (60% / 80% / 95%), and unlock progression.
- **7 Destructible Materials with 3-Stage Damage Textures**: Wood, Stone Bricks, Red Bricks, Metal, Ice, Glass, and Magical Crystal dynamically transition from Normal → Slightly Damaged → Heavily Damaged → Shattered Debris.
- **Interactive Three.js 3D Siege Studio (`/studio-3d`)**: Composite 3–12 part procedural PBR catapult, counterweight trebuchet, and heavy slingshot alongside an interactive destructible 3D castle with exploded-assembly slider and camera presets.
- **Educational Physics Laboratory (`/lab`)**: Modify gravity, projectile mass, launch angle, velocity, friction, air drag, restitution, and durability live with debug AABB bounds, velocity vectors, Recharts trajectory/energy plots, and an integrated Gemini AI Physics & Art Director (`gemini-3.1-flash-lite` fast mode + `gemini-4-carbon` / `gemini-4-hydrogen` high-thinking mode).
- **Local Demonstration Authentication & Persistence**: Separate browser-local player profiles using salted Web Crypto `PBKDF2-SHA256` password verifiers (never plaintext), Guest Mode with guest-to-account progress transfer, Local Leaderboard, real event-driven Achievements, and validated JSON save export/import.

## Governing Physics Equations

1. **Parabolic Projectile Kinematics**:
   - $x(t) = v_0 \cos(\theta) \cdot t$
   - $y(t) = v_0 \sin(\theta) \cdot t - \frac{1}{2} g t^2$
2. **Kinetic Energy & Momentum**:
   - $E_k = \frac{1}{2} m (v_x^2 + v_y^2)$
   - $p = m \cdot v$
3. **Impulse-Momentum Collision Resolution**:
   - $J = \frac{-(1 + e)(\vec{v}_{rel} \cdot \vec{n})}{m_1^{-1} + m_2^{-1}}$

## Installation & Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run lint
```

## Asset Licensing & Provenance

- **Kingdom Environments**: Original AI-generated 16:9 medieval fantasy panoramas stored in `/src/assets/images/` (royalty-free original studio IP).
- **Destructible Material Textures & VFX**: 100% procedural HTML5 Canvas PBR generators (`src/three/proceduralTextures.ts`) under MIT / Original Procedural license.
- **3D Models & Audio**: 100% procedural Three.js composite geometry and Web Audio API synthesis (`src/three/siegeAudio.ts`) with zero external asset dependencies.

## Testing Checklist

1. Register a local account or launch Guest Mode via `/auth/login`, refresh the page, and confirm session & progress restoration.
2. Play Level 1 (`/play/gv-1`) using drag-to-aim, sliders, or keyboard arrows + Spacebar; verify castle stability before launch, damage cracks, star rating modal, and Level 2 unlock.
3. Open `/lab` to modify gravity/mass/drag, toggle Debug Bounds, fire a shot, inspect live Recharts elevation/energy curves, and run an AI Director analysis.
4. Open `/studio-3d` to switch kingdoms, launchers, camera presets, adjust the Exploded View slider, and launch 3D shots.
5. Export and re-import save JSON in `/settings`.

## Known Limitations

- Authentication and leaderboards are strictly **local browser demonstrations** using LocalStorage and Web Crypto PBKDF2; they do not sync across devices or act as production backend authentication.
- Deep-thinking `gemini-4-carbon` analysis requires a billing-enabled Gemini API key in **Settings > Secrets**; Fast Critique (`gemini-3.1-flash-lite`) and Standard High Thinking (`gemini-4-hydrogen`) remain available for standard keys.
