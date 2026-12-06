import Matter from "matter-js";
import { BlockShape, CampaignLevel, CastleBlockBlueprint } from "../data/levels";
import {
  DESTRUCTIBLE_MATERIALS,
  KINGDOM_ENVIRONMENTS,
  KingdomEnvironment,
  LauncherId,
  MaterialId,
  PROJECTILE_SPECS,
  ProjectileId,
} from "../data/siegeData";
import { DamageStage, renderMaterialCanvas } from "../three/proceduralTextures";
import { siegeAudio } from "../three/siegeAudio";

export const ARENA_WIDTH = 1400;
export const ARENA_HEIGHT = 760;
export const GROUND_Y = 620; // Bottom ~18.5% flat horizontal gameplay platform
export const LAUNCHER_X = 215;
export const LAUNCHER_PIVOT_Y = GROUND_Y - 56;
export const CASTLE_ORIGIN_X = 1045;

export interface PhysicsLabConfig {
  gravity: number; // default 1.0 (represents ~9.8 m/s^2 scaled)
  projectileMass: number; // multiplier 0.5..2.5
  friction: number; // 0.05..1.0
  airResistance: number; // 0.001..0.05
  restitution: number; // 0.05..0.9
  durabilityMultiplier: number; // 0.4..2.0
  showDebug: boolean;
}

export interface LiveTelemetry {
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  acceleration: number;
  kineticEnergy: number;
  momentum: number;
  collisionCount: number;
  flightTime: number;
  destructionPct: number;
  score: number;
  activeProjectileInFlight: boolean;
  trajectorySamples: Array<{ t: number; x: number; y: number; ke: number }>;
}

interface BlockEntity {
  id: string;
  body: Matter.Body;
  w: number;
  h: number;
  material: MaterialId;
  shape: BlockShape;
  maxHp: number;
  hp: number;
  valuePoints: number;
  destroyed: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  shape: "circle" | "shard" | "smoke" | "spark" | "ring" | "fire";
  gravityScale: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

interface ActiveProjectile {
  body: Matter.Body;
  type: ProjectileId;
  radius: number;
  launchedAt: number;
  trail: Array<{ x: number; y: number }>;
  specialTriggered: boolean;
  prevSpeed: number;
  flightTime: number;
  settledTime: number;
}

export interface SiegeEngineCallbacks {
  onHudUpdate: (hud: {
    score: number;
    destructionPct: number;
    blocksRemaining: number;
    blocksTotal: number;
    projectilesRemaining: number;
    activeInFlight: boolean;
    lastChainBreaks: number;
  }) => void;
  onTelemetry?: (t: LiveTelemetry) => void;
  onLevelComplete?: (summary: {
    won: boolean;
    score: number;
    stars: number;
    destructionPct: number;
    projectilesUsed: number;
    maxSingleShotBreaks: number;
  }) => void;
}

// Offscreen texture cache shared across instances
const materialSpriteCache = new Map<string, HTMLCanvasElement>();

function getMaterialSprite(material: MaterialId, stage: DamageStage): HTMLCanvasElement {
  const key = `${material}_${stage}`;
  let cached = materialSpriteCache.get(key);
  if (!cached) {
    cached = document.createElement("canvas");
    cached.width = 160;
    cached.height = 160;
    renderMaterialCanvas(cached, material, stage);
    materialSpriteCache.set(key, cached);
  }
  return cached;
}

function getMaterialSpec(id: MaterialId) {
  return DESTRUCTIBLE_MATERIALS.find((m) => m.id === id) || DESTRUCTIBLE_MATERIALS[0];
}

function getProjectileSpec(id: ProjectileId) {
  return PROJECTILE_SPECS.find((p) => p.id === id) || PROJECTILE_SPECS[0];
}

export class SiegePhysicsEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private engine: Matter.Engine;
  private level: CampaignLevel;
  private env: KingdomEnvironment;
  private callbacks: SiegeEngineCallbacks;
  private labConfig?: PhysicsLabConfig;
  private isLabMode: boolean;

  private blocks: BlockEntity[] = [];
  private destroyedIds = new Set<string>();
  private particles: Particle[] = [];
  private ambientMotes: AmbientMote[] = [];
  private activeProjectile: ActiveProjectile | null = null;
  private bgImage: HTMLImageElement | null = null;
  private bgLoaded = false;

  private rafId = 0;
  private lastTime = 0;
  private accumulator = 0;
  private paused = false;
  private finished = false;
  private disposed = false;

  // Aiming & launcher animation state
  public aimAngleDeg = 42;
  public aimPowerPct = 72; // 15..100
  public selectedProjectileIndex = 0;
  public availableProjectiles: ProjectileId[] = [];
  private launcherArmAngle = -0.75; // radians
  private launcherRecoil = 0;
  private cameraShake = 0;
  private slowMoTimer = 0;
  private screenShakeEnabled = true;
  private particleMultiplier = 1;
  private showTrajectory = true;

  // Dragging interaction on canvas
  private isDragging = false;
  private dragStart = { x: LAUNCHER_X, y: LAUNCHER_PIVOT_Y };

  // Stats
  private score = 0;
  private projectilesUsed = 0;
  private currentShotBreaks = 0;
  private maxSingleShotBreaks = 0;
  private collisionCount = 0;
  private trajectorySamples: Array<{ t: number; x: number; y: number; ke: number }> = [];
  private hudThrottleTimer = 0;
  private settleAfterLastShotTimer = 0;

  constructor(
    canvas: HTMLCanvasElement,
    level: CampaignLevel,
    callbacks: SiegeEngineCallbacks,
    options?: {
      isLabMode?: boolean;
      labConfig?: PhysicsLabConfig;
      screenShake?: boolean;
      particleQuality?: "low" | "medium" | "high";
      showTrajectory?: boolean;
    },
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas context unavailable.");
    this.ctx = ctx;

    this.level = level;
    this.env =
      KINGDOM_ENVIRONMENTS.find((k) => k.id === level.kingdomId) || KINGDOM_ENVIRONMENTS[0];
    this.callbacks = callbacks;
    this.isLabMode = Boolean(options?.isLabMode);
    this.labConfig = options?.labConfig;
    this.screenShakeEnabled = options?.screenShake ?? true;
    this.showTrajectory = options?.showTrajectory ?? true;
    this.particleMultiplier =
      options?.particleQuality === "low" ? 0.45 : options?.particleQuality === "medium" ? 0.75 : 1.0;

    this.availableProjectiles = [...level.projectiles];

    // Initialize Matter.js engine with sleeping enabled for rock-solid pre-launch stability
    this.engine = Matter.Engine.create({
      enableSleeping: true,
      positionIterations: 10,
      velocityIterations: 8,
    });
    this.engine.gravity.y = this.labConfig ? this.labConfig.gravity : level.gravityScale;

    this.loadBackground();
    this.initAmbientMotes();
    this.buildWorld();
    this.attachCollisionHandlers();
    this.attachPointerHandlers();

    this.lastTime = performance.now();
    this.emitHud();
    this.loop(this.lastTime);
  }

  private loadBackground() {
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    img.onload = () => {
      this.bgImage = img;
      this.bgLoaded = true;
    };
    img.src = this.env.imageUrl;
  }

  private initAmbientMotes() {
    const count = Math.round(36 * this.particleMultiplier);
    this.ambientMotes = [];
    for (let i = 0; i < count; i++) {
      this.ambientMotes.push({
        x: Math.random() * ARENA_WIDTH,
        y: Math.random() * GROUND_Y,
        vx: (this.level.wind * 180 + (Math.random() - 0.5) * 22),
        vy: this.env.id === "volcanic_kingdom" ? -(14 + Math.random() * 24) : 8 + Math.random() * 18,
        size: 1.5 + Math.random() * 2.8,
        alpha: 0.25 + Math.random() * 0.45,
      });
    }
  }

  private buildWorld() {
    Matter.World.clear(this.engine.world, false);
    this.blocks = [];
    this.destroyedIds.clear();
    this.activeProjectile = null;
    this.score = 0;
    this.projectilesUsed = 0;
    this.currentShotBreaks = 0;
    this.maxSingleShotBreaks = 0;
    this.collisionCount = 0;
    this.finished = false;
    this.settleAfterLastShotTimer = 0;
    this.trajectorySamples = [];
    this.availableProjectiles = [...this.level.projectiles];
    this.selectedProjectileIndex = 0;

    // Static flat horizontal ground platform + invisible outer boundary walls
    const ground = Matter.Bodies.rectangle(ARENA_WIDTH / 2, GROUND_Y + 70, ARENA_WIDTH + 600, 140, {
      isStatic: true,
      friction: 0.9,
      restitution: 0.12,
      label: "ground",
    });
    const rightWall = Matter.Bodies.rectangle(ARENA_WIDTH + 180, ARENA_HEIGHT / 2, 60, ARENA_HEIGHT * 2, {
      isStatic: true,
      label: "boundary",
    });
    Matter.World.add(this.engine.world, [ground, rightWall]);

    // Build castle blocks from level blueprint
    const durScale = this.labConfig ? this.labConfig.durabilityMultiplier : 1.0;

    this.level.blocks.forEach((bp: CastleBlockBlueprint, idx: number) => {
      const mat = getMaterialSpec(bp.material);
      const cx = CASTLE_ORIGIN_X + bp.dx;
      const cy = GROUND_Y - bp.dyFromGround - bp.h / 2;

      const body = Matter.Bodies.rectangle(cx, cy, bp.w, bp.h, {
        density: (mat.massDensity / 1000) * 0.0022,
        friction: this.labConfig ? this.labConfig.friction : mat.friction,
        frictionStatic: 0.9,
        restitution: this.labConfig ? this.labConfig.restitution : mat.restitution,
        frictionAir: 0.012,
        label: `block_${idx}`,
      });

      // Put every block to sleep initially so castles remain completely stable before the first shot
      Matter.Sleeping.set(body, true);

      const maxHp = Math.round(mat.durability * durScale);
      const valuePoints = Math.round(mat.durability * 1.6 + (bp.isTargetCore ? 240 : 0));

      this.blocks.push({
        id: `block_${idx}`,
        body,
        w: bp.w,
        h: bp.h,
        material: bp.material,
        shape: bp.shape || "rect",
        maxHp,
        hp: maxHp,
        valuePoints,
        destroyed: false,
      });
      Matter.World.add(this.engine.world, body);
    });
  }

  private attachCollisionHandlers() {
    Matter.Events.on(this.engine, "collisionStart", (event) => {
      for (const pair of event.pairs) {
        const bodyA = pair.bodyA;
        const bodyB = pair.bodyB;

        const rvx = bodyA.velocity.x - bodyB.velocity.x;
        const rvy = bodyA.velocity.y - bodyB.velocity.y;
        const relSpeed = Math.hypot(rvx, rvy);

        // Ignore gentle resting contact so towers never self-damage before impact
        if (relSpeed < 1.45) continue;

        const isProjA = bodyA.label.startsWith("projectile_");
        const isProjB = bodyB.label.startsWith("projectile_");

        if (isProjA || isProjB) {
          this.collisionCount++;
        }

        // Compute effective reduced mass for realistic momentum/energy transfer
        const invMassA = bodyA.isStatic ? 0 : bodyA.inverseMass;
        const invMassB = bodyB.isStatic ? 0 : bodyB.inverseMass;
        const effMass = invMassA + invMassB > 0 ? 1 / (invMassA + invMassB) : 1;
        const impactEnergy = 0.5 * effMass * relSpeed * relSpeed;

        // Trigger projectile special abilities on first strong impact
        if ((isProjA || isProjB) && this.activeProjectile && !this.activeProjectile.specialTriggered) {
          const projBody = isProjA ? bodyA : bodyB;
          if (projBody === this.activeProjectile.body && relSpeed > 3.2) {
            this.activeProjectile.specialTriggered = true;
            this.triggerProjectileSpecial(this.activeProjectile, projBody.position.x, projBody.position.y);
          }
        }

        // Apply damage to struck castle blocks
        const blockA = this.blocks.find((b) => b.body === bodyA && !b.destroyed);
        const blockB = this.blocks.find((b) => b.body === bodyB && !b.destroyed);

        const projType = isProjA
          ? (bodyA.label.replace("projectile_", "") as ProjectileId)
          : isProjB
            ? (bodyB.label.replace("projectile_", "") as ProjectileId)
            : null;

        if (blockA) {
          const mult = this.getDamageMultiplier(projType, blockA.material);
          const dmg = impactEnergy * 11.5 * mult;
          if (dmg > 9) this.applyBlockDamage(blockA, dmg, projBodyOrOtherPos(bodyA, bodyB));
        }
        if (blockB) {
          const mult = this.getDamageMultiplier(projType, blockB.material);
          const dmg = impactEnergy * 11.5 * mult;
          if (dmg > 9) this.applyBlockDamage(blockB, dmg, projBodyOrOtherPos(bodyB, bodyA));
        }
      }
    });
  }

  private getDamageMultiplier(proj: ProjectileId | null, mat: MaterialId): number {
    if (!proj) return 0.72; // Block-on-block falling crush damage
    if (proj === "fireball" && (mat === "wood" || mat === "ice")) return 2.4;
    if (proj === "iron_ball" && (mat === "stone" || mat === "red_brick" || mat === "metal")) return 1.85;
    if (proj === "lightning_orb" && (mat === "metal" || mat === "crystal")) return 2.5;
    if (proj === "arcane_orb" && mat === "crystal") return 2.25;
    if (proj === "ice_ball" && (mat === "stone" || mat === "red_brick")) return 1.65;
    if (mat === "glass") return 3.0;
    return 1.25;
  }

  private triggerProjectileSpecial(proj: ActiveProjectile, ix: number, iy: number) {
    // Wake all blocks near impact for realistic chain collapse
    this.blocks.forEach((b) => {
      if (!b.destroyed) {
        const dist = Math.hypot(b.body.position.x - ix, b.body.position.y - iy);
        if (dist < 320) Matter.Sleeping.set(b.body, false);
      }
    });

    if (proj.type === "fireball") {
      this.spawnBurst(ix, iy, "#FF7A26", 28, "fire");
      this.spawnBurst(ix, iy, "#2E2D32", 14, "smoke");
      this.spawnRing(ix, iy, "#FF8A38", 110);
      this.applyRadialBlast(ix, iy, 155, 0.055, 165, "fireball");
      if (this.screenShakeEnabled) this.cameraShake = Math.max(this.cameraShake, 11);
    } else if (proj.type === "arcane_orb") {
      this.spawnBurst(ix, iy, "#6AB4FF", 30, "spark");
      this.spawnRing(ix, iy, "#5EA8FF", 130);
      this.applyRadialBlast(ix, iy, 185, 0.07, 130, "arcane_orb");
      if (this.screenShakeEnabled) this.cameraShake = Math.max(this.cameraShake, 9);
    } else if (proj.type === "ice_ball") {
      this.spawnBurst(ix, iy, "#B8EEFF", 26, "shard");
      this.spawnRing(ix, iy, "#8CD8F5", 105);
      this.applyRadialBlast(ix, iy, 145, 0.032, 115, "ice_ball");
    } else if (proj.type === "lightning_orb") {
      this.spawnBurst(ix, iy, "#C9EEFF", 32, "spark");
      this.spawnRing(ix, iy, "#8AD8FF", 120);
      // Conducts high shock damage across all Metal & Crystal blocks within 220px
      this.blocks.forEach((b) => {
        if (b.destroyed) return;
        const dist = Math.hypot(b.body.position.x - ix, b.body.position.y - iy);
        if (dist < 225 && (b.material === "metal" || b.material === "crystal")) {
          this.applyBlockDamage(b, 220 * (1 - dist / 260), { x: b.body.position.x, y: b.body.position.y });
          this.spawnBurst(b.body.position.x, b.body.position.y, "#A6E2FF", 10, "spark");
        }
      });
    } else if (proj.type === "iron_ball") {
      this.spawnBurst(ix, iy, "#F5B84C", 18, "spark");
      if (this.screenShakeEnabled) this.cameraShake = Math.max(this.cameraShake, 8);
    } else {
      this.spawnBurst(ix, iy, "#B8AD99", 14, "smoke");
    }
  }

  private applyRadialBlast(
    cx: number,
    cy: number,
    radius: number,
    forceMag: number,
    maxDamage: number,
    projType: ProjectileId,
  ) {
    for (const b of this.blocks) {
      if (b.destroyed) continue;
      const dx = b.body.position.x - cx;
      const dy = b.body.position.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > radius || dist < 0.001) continue;
      const falloff = 1 - dist / radius;
      Matter.Sleeping.set(b.body, false);
      Matter.Body.applyForce(b.body, b.body.position, {
        x: (dx / dist) * forceMag * falloff,
        y: (dy / dist) * forceMag * falloff - forceMag * 0.35 * falloff,
      });
      const mult = this.getDamageMultiplier(projType, b.material);
      this.applyBlockDamage(b, maxDamage * falloff * mult, { x: b.body.position.x, y: b.body.position.y });
    }
  }

  private applyBlockDamage(block: BlockEntity, damage: number, hitPos: { x: number; y: number }) {
    if (block.destroyed) return;
    block.hp -= damage;

    const mat = getMaterialSpec(block.material);
    if (block.hp <= 0) {
      if (this.destroyedIds.has(block.id)) return;
      this.destroyedIds.add(block.id);
      block.destroyed = true;
      Matter.World.remove(this.engine.world, block.body);

      this.currentShotBreaks++;
      this.maxSingleShotBreaks = Math.max(this.maxSingleShotBreaks, this.currentShotBreaks);
      const chainBonus = this.currentShotBreaks >= 3 ? this.currentShotBreaks * 35 : 0;
      this.score += block.valuePoints + chainBonus;

      // Wake nearby blocks so unsupported upper tiers fall naturally
      for (const other of this.blocks) {
        if (!other.destroyed) {
          const d = Math.hypot(
            other.body.position.x - block.body.position.x,
            other.body.position.y - block.body.position.y,
          );
          if (d < 220) Matter.Sleeping.set(other.body, false);
        }
      }

      // Material-specific debris shards & dust
      this.spawnBurst(block.body.position.x, block.body.position.y, mat.baseHex, 12, "shard");
      this.spawnBurst(block.body.position.x, block.body.position.y, mat.accentHex, 8, "smoke");
      if (block.material === "metal" || block.material === "crystal") {
        this.spawnBurst(block.body.position.x, block.body.position.y, "#F7C46C", 10, "spark");
      }

      if (this.screenShakeEnabled) {
        this.cameraShake = Math.min(14, this.cameraShake + 3.2);
      }
      if (this.currentShotBreaks >= 4) {
        this.slowMoTimer = 0.22; // Dramatic brief slow-motion destruction moment
      }
      siegeAudio.playImpact(block.material, true);
    } else {
      this.spawnBurst(hitPos.x, hitPos.y, mat.baseHex, 4, "shard");
      siegeAudio.playImpact(block.material, false);
    }
  }

  private spawnBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    shape: Particle["shape"],
  ) {
    const n = Math.max(2, Math.round(count * this.particleMultiplier));
    for (let i = 0; i < n; i++) {
      if (this.particles.length > 320) this.particles.shift();
      const angle = Math.random() * Math.PI * 2;
      const speed = shape === "smoke" ? 18 + Math.random() * 55 : 65 + Math.random() * 210;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (shape === "smoke" ? 45 : 70),
        size: shape === "smoke" ? 12 + Math.random() * 14 : shape === "spark" ? 3 + Math.random() * 3 : 5 + Math.random() * 7,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 11,
        alpha: 1,
        life: 0,
        maxLife: shape === "smoke" ? 0.75 + Math.random() * 0.45 : 0.45 + Math.random() * 0.55,
        color,
        shape,
        gravityScale: shape === "smoke" || shape === "fire" ? -0.18 : 0.9,
      });
    }
  }

  private spawnRing(x: number, y: number, color: string, maxRadius: number) {
    this.particles.push({
      x,
      y,
      vx: maxRadius,
      vy: 0,
      size: 10,
      rotation: 0,
      vRot: 0,
      alpha: 0.9,
      life: 0,
      maxLife: 0.34,
      color,
      shape: "ring",
      gravityScale: 0,
    });
  }

  public getLaunchVelocity(): { vx: number; vy: number; speed: number } {
    const rad = (this.aimAngleDeg * Math.PI) / 180;
    const launcherBoost =
      this.level.launcher === "trebuchet" ? 1.08 : this.level.launcher === "slingshot" ? 1.04 : 1.0;
    const speed = (10 + (this.aimPowerPct / 100) * 20.5) * launcherBoost;
    return {
      vx: Math.cos(rad) * speed,
      vy: -Math.sin(rad) * speed,
      speed,
    };
  }

  public launchProjectile(): boolean {
    if (this.paused || this.finished) return false;
    if (this.activeProjectile && this.activeProjectile.flightTime < 0.75) return false;

    const projType: ProjectileId | undefined = this.isLabMode
      ? this.availableProjectiles[this.selectedProjectileIndex] || "stone_ball"
      : this.availableProjectiles[this.selectedProjectileIndex];

    if (!projType) return false;

    // Remove previous projectile if still resting on field
    if (this.activeProjectile) {
      Matter.World.remove(this.engine.world, this.activeProjectile.body);
      this.activeProjectile = null;
    }

    if (!this.isLabMode) {
      this.availableProjectiles.splice(this.selectedProjectileIndex, 1);
      if (this.selectedProjectileIndex >= this.availableProjectiles.length) {
        this.selectedProjectileIndex = Math.max(0, this.availableProjectiles.length - 1);
      }
    }

    const spec = getProjectileSpec(projType);
    const radius = Math.round(spec.radiusM * 36);
    const massMult = this.labConfig ? this.labConfig.projectileMass : 1.0;
    const airFriction = this.labConfig ? this.labConfig.airResistance : spec.drag;
    const restitution = this.labConfig ? this.labConfig.restitution : 0.32;

    const launchX = LAUNCHER_X + 24;
    const launchY = LAUNCHER_PIVOT_Y - 18;

    const body = Matter.Bodies.circle(launchX, launchY, radius, {
      density: (spec.massKg / 45) * 0.0085 * massMult,
      restitution,
      friction: this.labConfig ? this.labConfig.friction : 0.45,
      frictionAir: airFriction,
      label: `projectile_${projType}`,
    });

    const { vx, vy, speed } = this.getLaunchVelocity();
    Matter.Body.setVelocity(body, { x: vx, y: vy });
    Matter.Body.setAngularVelocity(body, 0.22);
    Matter.World.add(this.engine.world, body);

    this.activeProjectile = {
      body,
      type: projType,
      radius,
      launchedAt: performance.now(),
      trail: [{ x: launchX, y: launchY }],
      specialTriggered: false,
      prevSpeed: speed,
      flightTime: 0,
      settledTime: 0,
    };

    this.projectilesUsed++;
    this.currentShotBreaks = 0;
    this.settleAfterLastShotTimer = 0;
    this.trajectorySamples = [];
    this.launcherArmAngle = 0.65;
    this.launcherRecoil = 1;

    siegeAudio.playLaunch(projType);
    this.emitHud();
    return true;
  }

  public setAim(angleDeg: number, powerPct: number) {
    this.aimAngleDeg = Math.max(8, Math.min(82, angleDeg));
    this.aimPowerPct = Math.max(15, Math.min(100, powerPct));
  }

  public selectProjectile(index: number) {
    if (index >= 0 && index < this.availableProjectiles.length) {
      this.selectedProjectileIndex = index;
    }
  }

  public setPaused(p: boolean) {
    this.paused = p;
  }

  public updateLabConfig(cfg: PhysicsLabConfig) {
    this.labConfig = cfg;
    this.engine.gravity.y = cfg.gravity;
    for (const b of this.blocks) {
      if (!b.destroyed) {
        b.body.friction = cfg.friction;
        b.body.restitution = cfg.restitution;
      }
    }
  }

  public resetLevel() {
    this.particles = [];
    this.buildWorld();
    this.emitHud();
  }

  public getDestructionPct(): number {
    if (this.blocks.length === 0) return 0;
    const destroyedCount = this.blocks.filter((b) => b.destroyed).length;
    return Math.round((destroyedCount / this.blocks.length) * 100);
  }

  private emitHud() {
    const blocksRemaining = this.blocks.filter((b) => !b.destroyed).length;
    this.callbacks.onHudUpdate({
      score: this.score,
      destructionPct: this.getDestructionPct(),
      blocksRemaining,
      blocksTotal: this.blocks.length,
      projectilesRemaining: this.availableProjectiles.length,
      activeInFlight: Boolean(this.activeProjectile),
      lastChainBreaks: this.currentShotBreaks,
    });
  }

  private canvasToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = ARENA_WIDTH / rect.width;
    const scaleY = ARENA_HEIGHT / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (this.paused || this.finished) return;
    const pt = this.canvasToWorld(e.clientX, e.clientY);
    const dist = Math.hypot(pt.x - LAUNCHER_X, pt.y - LAUNCHER_PIVOT_Y);
    if (dist < 240) {
      this.isDragging = true;
      this.dragStart = { x: LAUNCHER_X, y: LAUNCHER_PIVOT_Y };
      this.canvas.setPointerCapture(e.pointerId);
      this.updateAimFromDrag(pt.x, pt.y);
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.isDragging) return;
    const pt = this.canvasToWorld(e.clientX, e.clientY);
    this.updateAimFromDrag(pt.x, pt.y);
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (!this.isDragging) return;
    this.isDragging = false;
    try {
      this.canvas.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    this.launchProjectile();
  };

  private updateAimFromDrag(wx: number, wy: number) {
    // Slingshot pull-back vector: dragging back & down aims forward & up
    const dx = this.dragStart.x - wx;
    const dy = wy - this.dragStart.y;
    const pullDist = Math.hypot(dx, dy);
    if (pullDist < 12) return;
    const angleRad = Math.atan2(Math.max(10, dy), Math.max(12, dx));
    const angleDeg = (angleRad * 180) / Math.PI;
    const powerPct = Math.min(100, Math.max(18, (pullDist / 165) * 100));
    this.setAim(angleDeg, powerPct);
  }

  private attachPointerHandlers() {
    this.canvas.addEventListener("pointerdown", this.handlePointerDown);
    this.canvas.addEventListener("pointermove", this.handlePointerMove);
    this.canvas.addEventListener("pointerup", this.handlePointerUp);
  }

  private stepPhysics(fixedDtMs: number) {
    const dtSec = fixedDtMs / 1000;

    // Apply subtle kingdom wind force to flying projectile
    if (this.activeProjectile) {
      const pBody = this.activeProjectile.body;
      if (Math.abs(this.level.wind) > 0.001 && !this.isLabMode) {
        Matter.Body.applyForce(pBody, pBody.position, {
          x: this.level.wind * 0.0018,
          y: 0,
        });
      }
      // Clamp extreme high speeds for clean tunneling prevention
      const sp = Math.hypot(pBody.velocity.x, pBody.velocity.y);
      if (sp > 38) {
        const s = 38 / sp;
        Matter.Body.setVelocity(pBody, { x: pBody.velocity.x * s, y: pBody.velocity.y * s });
      }
    }

    Matter.Engine.update(this.engine, fixedDtMs);

    // Update launcher arm recoil animation
    const targetRestAngle = -0.78 + ((this.aimPowerPct - 50) / 100) * 0.25;
    this.launcherArmAngle += (targetRestAngle - this.launcherArmAngle) * Math.min(1, dtSec * 6.5);
    this.launcherRecoil = Math.max(0, this.launcherRecoil - dtSec * 3.5);
    this.cameraShake = Math.max(0, this.cameraShake - dtSec * 28);

    // Track active projectile trail & telemetry
    if (this.activeProjectile) {
      const ap = this.activeProjectile;
      ap.flightTime += dtSec;
      const pos = ap.body.position;
      const vel = ap.body.velocity;
      const speed = Math.hypot(vel.x, vel.y);

      const lastPt = ap.trail[ap.trail.length - 1];
      if (!lastPt || Math.hypot(pos.x - lastPt.x, pos.y - lastPt.y) > 10) {
        ap.trail.push({ x: pos.x, y: pos.y });
        if (ap.trail.length > 48) ap.trail.shift();
      }

      // Emit flame/frost/lightning flight trail particles
      if (ap.type === "fireball" && Math.random() < 0.55) {
        this.spawnBurst(pos.x, pos.y, "#FF8030", 1, "fire");
      } else if (ap.type === "ice_ball" && Math.random() < 0.45) {
        this.spawnBurst(pos.x, pos.y, "#B8EEFF", 1, "shard");
      } else if ((ap.type === "arcane_orb" || ap.type === "lightning_orb") && Math.random() < 0.5) {
        this.spawnBurst(pos.x, pos.y, ap.type === "lightning_orb" ? "#C2ECFF" : "#6AA8FF", 1, "spark");
      }

      // Lab telemetry sampling
      const mass = ap.body.mass;
      const ke = 0.5 * mass * speed * speed;
      const accel = Math.abs(speed - ap.prevSpeed) / dtSec;
      ap.prevSpeed = speed;

      if (this.isLabMode && this.trajectorySamples.length < 120 && Math.floor(ap.flightTime * 20) > this.trajectorySamples.length) {
        this.trajectorySamples.push({
          t: Number(ap.flightTime.toFixed(2)),
          x: Math.round(pos.x - LAUNCHER_X),
          y: Math.max(0, Math.round(GROUND_Y - pos.y)),
          ke: Number(ke.toFixed(1)),
        });
      }

      if (this.callbacks.onTelemetry) {
        this.callbacks.onTelemetry({
          x: Math.round(pos.x - LAUNCHER_X),
          y: Math.max(0, Math.round(GROUND_Y - pos.y)),
          vx: Number(vel.x.toFixed(2)),
          vy: Number((-vel.y).toFixed(2)),
          speed: Number(speed.toFixed(2)),
          acceleration: Number(accel.toFixed(2)),
          kineticEnergy: Number(ke.toFixed(1)),
          momentum: Number((mass * speed).toFixed(2)),
          collisionCount: this.collisionCount,
          flightTime: Number(ap.flightTime.toFixed(2)),
          destructionPct: this.getDestructionPct(),
          score: this.score,
          activeProjectileInFlight: true,
          trajectorySamples: [...this.trajectorySamples],
        });
      }

      // Off-screen or settled cleanup
      if (speed < 0.45 || pos.x > ARENA_WIDTH + 120 || pos.x < -120 || pos.y > ARENA_HEIGHT + 120) {
        ap.settledTime += dtSec;
        if (ap.settledTime > 1.2 || pos.x > ARENA_WIDTH + 120 || pos.y > ARENA_HEIGHT + 120) {
          Matter.World.remove(this.engine.world, ap.body);
          this.activeProjectile = null;
          this.emitHud();
        }
      } else {
        ap.settledTime = 0;
      }
    }

    // Remove blocks knocked far off-screen
    for (const b of this.blocks) {
      if (!b.destroyed && (b.body.position.y > ARENA_HEIGHT + 150 || b.body.position.x > ARENA_WIDTH + 220)) {
        this.applyBlockDamage(b, b.maxHp + 100, b.body.position);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtSec;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.shape === "ring") {
        p.size = (p.life / p.maxLife) * p.vx;
        p.alpha = 1 - p.life / p.maxLife;
      } else {
        p.vy += 420 * p.gravityScale * dtSec;
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        p.rotation += p.vRot * dtSec;
        p.alpha = 1 - p.life / p.maxLife;
      }
    }

    // Update ambient kingdom motes
    for (const m of this.ambientMotes) {
      m.x += m.vx * dtSec;
      m.y += m.vy * dtSec;
      if (m.x > ARENA_WIDTH) m.x = 0;
      if (m.x < 0) m.x = ARENA_WIDTH;
      if (m.y > GROUND_Y) m.y = 0;
      if (m.y < 0) m.y = GROUND_Y;
    }

    // Check campaign victory / defeat condition
    if (!this.isLabMode && !this.finished) {
      const pct = this.getDestructionPct();
      if (pct >= this.level.threeStarPct) {
        this.finishCampaign(true);
      } else if (this.availableProjectiles.length === 0 && !this.activeProjectile) {
        this.settleAfterLastShotTimer += dtSec;
        if (this.settleAfterLastShotTimer > 1.8) {
          this.finishCampaign(pct >= this.level.targetDestructionPct);
        }
      }
    }

    this.hudThrottleTimer += dtSec;
    if (this.hudThrottleTimer >= 0.14) {
      this.hudThrottleTimer = 0;
      this.emitHud();
    }
  }

  private finishCampaign(won: boolean) {
    if (this.finished) return;
    this.finished = true;
    const pct = this.getDestructionPct();
    let stars = 0;
    if (won) {
      stars = 1;
      if (pct >= this.level.twoStarPct) stars = 2;
      if (pct >= this.level.threeStarPct) stars = 3;
      // Add remaining projectile bonus + completion bonus
      const ammoBonus = this.availableProjectiles.length * 450;
      const clearBonus = 600 + stars * 300;
      this.score += ammoBonus + clearBonus;
      siegeAudio.playVictory();
      this.spawnBurst(CASTLE_ORIGIN_X, GROUND_Y - 180, "#D4AF37", 36, "spark");
    }
    this.emitHud();
    this.callbacks.onLevelComplete?.({
      won,
      score: this.score,
      stars,
      destructionPct: pct,
      projectilesUsed: this.projectilesUsed,
      maxSingleShotBreaks: this.maxSingleShotBreaks,
    });
  }

  private drawPredictedTrajectory(ctx: CanvasRenderingContext2D) {
    if (!this.showTrajectory || this.availableProjectiles.length === 0) return;

    const projType = this.availableProjectiles[this.selectedProjectileIndex] || "stone_ball";
    const spec = getProjectileSpec(projType);
    const airFriction = this.labConfig ? this.labConfig.airResistance : spec.drag;
    const gravY = this.engine.gravity.y;

    let x = LAUNCHER_X + 24;
    let y = LAUNCHER_PIVOT_Y - 18;
    const { vx: ivx, vy: ivy } = this.getLaunchVelocity();
    let vx = ivx;
    let vy = ivy;

    // Match Matter.js fixed step (16.667ms)
    const dt = 1000 / 60;
    const gravityScale = 0.001; // Matter.js default gravity scale
    const frictionFactor = 1 - airFriction;

    ctx.save();
    for (let step = 1; step <= 62; step++) {
      // Matter.js Verlet-style velocity step approximation
      vy += gravY * gravityScale * dt * dt * 0.56;
      vx *= frictionFactor;
      vy *= frictionFactor;
      x += vx;
      y += vy;

      if (y >= GROUND_Y || x > ARENA_WIDTH) break;
      if (step % 3 === 0) {
        const t = 1 - step / 66;
        ctx.fillStyle = `rgba(212, 175, 55, ${(t * 0.85).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, 2.5 + t * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawLauncher(ctx: CanvasRenderingContext2D, launcher: LauncherId) {
    ctx.save();
    ctx.translate(LAUNCHER_X, GROUND_Y);

    // Contact shadow on ground
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(0, 2, 62, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    if (launcher === "catapult") {
      // Throwing arm pivoting at (-10, -48)
      ctx.save();
      ctx.translate(-10, -48);
      ctx.rotate(this.launcherArmAngle);
      // Timber throwing spar
      ctx.fillStyle = "#6B3E1E";
      ctx.strokeStyle = "#2E190B";
      ctx.lineWidth = 2;
      ctx.fillRect(-78, -6, 94, 12);
      ctx.strokeRect(-78, -6, 94, 12);
      // Iron-banded spoon cup at left tip
      ctx.fillStyle = "#4A2A14";
      ctx.beginPath();
      ctx.arc(-74, -4, 16, Math.PI * 0.1, Math.PI * 1.15);
      ctx.fill();
      ctx.strokeStyle = "#8C939E";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      // Main oak chassis frame
      ctx.fillStyle = "#7B4A26";
      ctx.strokeStyle = "#2A180A";
      ctx.lineWidth = 2;
      ctx.fillRect(-52, -32, 104, 18);
      ctx.strokeRect(-52, -32, 104, 18);

      // Vertical torsion uprights & stop bar
      ctx.fillStyle = "#5E361B";
      ctx.fillRect(10, -68, 14, 42);
      ctx.strokeRect(10, -68, 14, 42);
      ctx.fillRect(-26, -54, 14, 28);
      ctx.strokeRect(-26, -54, 14, 28);

      // Spoked iron-rimmed wheels
      [-34, 34].forEach((wx) => {
        ctx.fillStyle = "#3E2614";
        ctx.beginPath();
        ctx.arc(wx, -16, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#8A929C";
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.fillStyle = "#D4AF37";
        ctx.beginPath();
        ctx.arc(wx, -16, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (launcher === "trebuchet") {
      // Pivoting counterweight beam
      ctx.save();
      ctx.translate(0, -86);
      ctx.rotate(this.launcherArmAngle * 0.85);
      ctx.fillStyle = "#6F4322";
      ctx.strokeStyle = "#241409";
      ctx.lineWidth = 2;
      ctx.fillRect(-88, -6, 124, 11);
      ctx.strokeRect(-88, -6, 124, 11);
      // Heavy iron-strapped stone counterweight box
      ctx.fillStyle = "#52565E";
      ctx.fillRect(20, 4, 28, 30);
      ctx.strokeStyle = "#D4AF37";
      ctx.strokeRect(20, 4, 28, 30);
      ctx.restore();

      // Tall A-frame timber trestle
      ctx.strokeStyle = "#6B3E1E";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(-48, -4);
      ctx.lineTo(0, -90);
      ctx.lineTo(48, -4);
      ctx.stroke();

      ctx.fillStyle = "#543018";
      ctx.fillRect(-56, -14, 112, 14);
      ctx.fillStyle = "#D4AF37";
      ctx.beginPath();
      ctx.arc(0, -86, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Heavy Siege Slingshot Y-fork stanchion
      ctx.fillStyle = "#4A4E54";
      ctx.fillRect(-34, -14, 68, 14); // Stone plinth
      ctx.strokeStyle = "#6B3F1E";
      ctx.lineWidth = 12;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, -48);
      ctx.lineTo(-16, -86);
      ctx.moveTo(0, -48);
      ctx.lineTo(18, -84);
      ctx.stroke();

      // Elastic tension cords pulled back according to power/angle
      const rad = (this.aimAngleDeg * Math.PI) / 180;
      const pull = (this.aimPowerPct / 100) * 44;
      const px = -Math.cos(rad) * pull;
      const py = -74 + Math.sin(rad) * pull * 0.65;
      ctx.strokeStyle = "#C9A45C";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-16, -84);
      ctx.lineTo(px, py);
      ctx.lineTo(18, -82);
      ctx.stroke();
    }

    // Draw loaded ready projectile in launcher bay if idle
    if (!this.activeProjectile && this.availableProjectiles.length > 0) {
      const nextProj = this.availableProjectiles[this.selectedProjectileIndex] || "stone_ball";
      this.drawProjectileOrb(ctx, 20, -64, 14, nextProj);
    }

    ctx.restore();
  }

  private drawProjectileOrb(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    type: ProjectileId,
  ) {
    const spec = getProjectileSpec(type);
    ctx.save();
    ctx.translate(x, y);

    // Outer glow for elemental orbs
    if (type === "fireball" || type === "arcane_orb" || type === "lightning_orb" || type === "ice_ball") {
      const glow = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.9);
      glow.addColorStop(0, spec.colorHex);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.32, r * 0.15, 0, 0, r);
    if (type === "stone_ball") {
      grad.addColorStop(0, "#B8B6AE");
      grad.addColorStop(1, "#55544F");
    } else if (type === "iron_ball") {
      grad.addColorStop(0, "#858E99");
      grad.addColorStop(0.6, "#3C424A");
      grad.addColorStop(1, "#1D2126");
    } else if (type === "fireball") {
      grad.addColorStop(0, "#FFF3B0");
      grad.addColorStop(0.5, "#F27D24");
      grad.addColorStop(1, "#A62612");
    } else if (type === "ice_ball") {
      grad.addColorStop(0, "#F0FCFF");
      grad.addColorStop(0.55, "#78C9E8");
      grad.addColorStop(1, "#2A6D94");
    } else if (type === "arcane_orb") {
      grad.addColorStop(0, "#DCEEFF");
      grad.addColorStop(0.55, "#4E8FE0");
      grad.addColorStop(1, "#1C3566");
    } else {
      grad.addColorStop(0, "#FFFFFF");
      grad.addColorStop(0.5, "#9CE2FF");
      grad.addColorStop(1, "#2D78B8");
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  private render() {
    const ctx = this.ctx;
    ctx.save();

    // Camera shake offset
    if (this.cameraShake > 0.2 && this.screenShakeEnabled) {
      const sx = (Math.random() - 0.5) * this.cameraShake;
      const sy = (Math.random() - 0.5) * this.cameraShake;
      ctx.translate(sx, sy);
    }

    // 1. High-resolution generated kingdom backdrop
    if (this.bgLoaded && this.bgImage) {
      ctx.drawImage(this.bgImage, 0, 0, ARENA_WIDTH, GROUND_Y + 40);
      // Subtle atmospheric scrim so foreground physics structures pop crisply
      const scrim = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      scrim.addColorStop(0, "rgba(11, 15, 20, 0.22)");
      scrim.addColorStop(0.65, "rgba(11, 15, 20, 0.14)");
      scrim.addColorStop(1, "rgba(11, 15, 20, 0.42)");
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, ARENA_WIDTH, GROUND_Y);
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, this.env.skyHex);
      sky.addColorStop(1, this.env.fogHex);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, ARENA_WIDTH, GROUND_Y);
    }

    // 2. Ambient kingdom particles (pollen, fog spores, desert sand, snow, embers, sun motes)
    ctx.fillStyle = this.env.particleHex;
    for (const m of this.ambientMotes) {
      ctx.globalAlpha = m.alpha;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Flat horizontal gameplay platform (bottom ~20%)
    const gGrad = ctx.createLinearGradient(0, GROUND_Y, 0, ARENA_HEIGHT);
    gGrad.addColorStop(0, this.env.groundHex);
    gGrad.addColorStop(0.24, this.env.groundTrimHex);
    gGrad.addColorStop(1, "#0D1117");
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, ARENA_HEIGHT - GROUND_Y);

    // Crisp ground rim trim line
    ctx.fillStyle = "rgba(212, 175, 55, 0.32)";
    ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, 3);

    // Subtle medieval flagstone mortar ticks across the platform
    ctx.strokeStyle = "rgba(0,0,0,0.28)";
    ctx.lineWidth = 1.5;
    for (let gx = 40; gx < ARENA_WIDTH; gx += 70) {
      ctx.beginPath();
      ctx.moveTo(gx, GROUND_Y + 3);
      ctx.lineTo(gx - 12, GROUND_Y + 36);
      ctx.stroke();
    }

    // 4. Dotted predicted trajectory curve
    this.drawPredictedTrajectory(ctx);

    // 5. Animated Launcher on left
    this.drawLauncher(ctx, this.level.launcher);

    // 6. Destructible Castle Rigid Bodies with 3-stage procedural PBR damage sprites
    for (const block of this.blocks) {
      if (block.destroyed) continue;
      const ratio = block.hp / block.maxHp;
      const stage: DamageStage = ratio > 0.66 ? 0 : ratio > 0.33 ? 1 : 2;
      const sprite = getMaterialSprite(block.material, stage);

      ctx.save();
      ctx.translate(block.body.position.x, block.body.position.y);
      ctx.rotate(block.body.angle);

      if (block.shape === "roof") {
        // Triangular medieval pitched slate turret roof
        ctx.beginPath();
        ctx.moveTo(-block.w / 2, block.h / 2);
        ctx.lineTo(0, -block.h / 2);
        ctx.lineTo(block.w / 2, block.h / 2);
        ctx.closePath();
        ctx.save();
        ctx.clip();
        ctx.drawImage(sprite, -block.w / 2, -block.h / 2, block.w, block.h);
        ctx.restore();
        ctx.strokeStyle = "#1B1E24";
        ctx.lineWidth = 2;
        ctx.stroke();
        // Antique gold finial tip
        ctx.fillStyle = "#D4AF37";
        ctx.beginPath();
        ctx.arc(0, -block.h / 2 - 4, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.drawImage(sprite, -block.w / 2, -block.h / 2, block.w, block.h);
        ctx.strokeStyle = block.material === "crystal" ? "#D4AF37" : "rgba(10, 12, 16, 0.72)";
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-block.w / 2, -block.h / 2, block.w, block.h);
      }

      // Thin health indicator only when damaged
      if (ratio < 0.99) {
        const barW = Math.max(22, block.w - 8);
        ctx.fillStyle = "rgba(11, 15, 20, 0.78)";
        ctx.fillRect(-barW / 2, -block.h / 2 - 8, barW, 4);
        ctx.fillStyle = ratio > 0.5 ? "#D4AF37" : "#D64933";
        ctx.fillRect(-barW / 2, -block.h / 2 - 8, barW * Math.max(0, ratio), 4);
      }
      ctx.restore();
    }

    // 7. Active Projectile + Motion Trail
    if (this.activeProjectile) {
      const ap = this.activeProjectile;
      const spec = getProjectileSpec(ap.type);
      // Trail
      for (let i = 1; i < ap.trail.length; i++) {
        const alpha = (i / ap.trail.length) * 0.6;
        ctx.strokeStyle = spec.colorHex;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = (i / ap.trail.length) * (ap.radius * 0.85);
        ctx.beginPath();
        ctx.moveTo(ap.trail[i - 1].x, ap.trail[i - 1].y);
        ctx.lineTo(ap.trail[i].x, ap.trail[i].y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      this.drawProjectileOrb(ctx, ap.body.position.x, ap.body.position.y, ap.radius, ap.type);
    }

    // 8. VFX Particles & Shards
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      if (p.shape === "ring") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === "shard") {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. Physics Lab Debug Overlay (Collision AABB bounds, Velocity Vectors, Centers of Mass)
    if (this.labConfig?.showDebug) {
      ctx.save();
      for (const b of this.blocks) {
        if (b.destroyed) continue;
        const { min, max } = b.body.bounds;
        ctx.strokeStyle = b.body.isSleeping ? "rgba(98, 169, 199, 0.55)" : "rgba(212, 175, 55, 0.9)";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(min.x, min.y, max.x - min.x, max.y - min.y);
        // Center of mass dot
        ctx.fillStyle = "#D4AF37";
        ctx.beginPath();
        ctx.arc(b.body.position.x, b.body.position.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.activeProjectile) {
        const pb = this.activeProjectile.body;
        ctx.strokeStyle = "#5CE0A0";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pb.position.x, pb.position.y);
        ctx.lineTo(pb.position.x + pb.velocity.x * 5, pb.position.y + pb.velocity.y * 5);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    const rawDt = Math.min(50, now - this.lastTime);
    this.lastTime = now;

    if (!this.paused) {
      let timeScale = 1.0;
      if (this.slowMoTimer > 0) {
        this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt / 1000);
        timeScale = 0.42;
      }
      this.accumulator += rawDt * timeScale;
      const fixedStep = 1000 / 60;
      let steps = 0;
      while (this.accumulator >= fixedStep && steps < 4) {
        this.stepPhysics(fixedStep);
        this.accumulator -= fixedStep;
        steps++;
      }
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.canvas.removeEventListener("pointerup", this.handlePointerUp);
    Matter.Events.off(this.engine, "collisionStart");
    Matter.World.clear(this.engine.world, false);
    Matter.Engine.clear(this.engine);
  }
}

function projBodyOrOtherPos(a: Matter.Body, b: Matter.Body): { x: number; y: number } {
  return {
    x: (a.position.x + b.position.x) * 0.5,
    y: (a.position.y + b.position.y) * 0.5,
  };
}
