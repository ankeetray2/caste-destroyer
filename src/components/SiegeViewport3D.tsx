import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { ChevronDown, ChevronUp, Crosshair, RotateCcw } from "lucide-react";
import {
  KINGDOM_ENVIRONMENTS,
  KingdomId,
  LauncherId,
  MaterialId,
  PROJECTILE_SPECS,
  ProjectileId,
} from "../data/siegeData";
import {
  createContactShadowTexture,
  createGroundTexture,
  createMaterialTexture,
} from "../three/proceduralTextures";
import { siegeAudio } from "../three/siegeAudio";

type CameraPreset = "side25d" | "hero3d" | "launcher" | "fortress";

interface Block3D {
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  explodeDir: THREE.Vector3;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  dynamic: boolean;
  materialId: MaterialId;
  halfW: number;
  halfH: number;
  halfD: number;
  hp: number;
  destroyed: boolean;
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number]; label: string }> = {
  side25d: { pos: [0, 5.2, 23.5], target: [0, 3.2, 0], label: "2.5D Side View" },
  hero3d: { pos: [-9.5, 7.6, 17.5], target: [1.2, 3.0, 0], label: "3D Hero Orbit" },
  launcher: { pos: [-7.2, 3.6, 8.2], target: [-7.8, 1.8, 0], label: "Launcher Detail" },
  fortress: { pos: [7.6, 6.2, 11.4], target: [6.8, 3.4, 0], label: "Fortress Close-Up" },
};

// Module-scope pre-allocated scratch math helpers (zero GC inside animation loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Builds a composite 6-to-10 part procedural 3D medieval launcher grounded at bottom-center (y = 0).
 */
function buildCompositeLauncher3D(
  launcherType: LauncherId,
  woodMat: THREE.MeshStandardMaterial,
  darkWoodMat: THREE.MeshStandardMaterial,
  ironMat: THREE.MeshStandardMaterial,
  goldMat: THREE.MeshStandardMaterial,
  ropeMat: THREE.MeshStandardMaterial,
): { group: THREE.Group; armPivot: THREE.Group } {
  const group = new THREE.Group();
  const armPivot = new THREE.Group();

  if (launcherType === "catapult") {
    // 1. Primary chassis side beams
    const railGeo = new THREE.BoxGeometry(3.4, 0.28, 0.26);
    const leftRail = new THREE.Mesh(railGeo, woodMat);
    leftRail.position.set(0, 0.56, 0.72);
    const rightRail = new THREE.Mesh(railGeo, woodMat);
    rightRail.position.set(0, 0.56, -0.72);
    group.add(leftRail, rightRail);

    // 2. Cross-braced deck planks
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.3), darkWoodMat);
    deck.position.set(0, 0.68, 0);
    group.add(deck);

    // 3. A-frame uprights & iron-capped crossbar
    const postGeo = new THREE.BoxGeometry(0.24, 1.65, 0.24);
    const postL = new THREE.Mesh(postGeo, woodMat);
    postL.position.set(0.65, 1.4, 0.72);
    const postR = new THREE.Mesh(postGeo, woodMat);
    postR.position.set(0.65, 1.4, -0.72);
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 1.78), ironMat);
    crossbar.position.set(0.65, 2.08, 0);
    group.add(postL, postR, crossbar);

    // 4. Four spoked iron-rimmed wheels sitting flush at y=0
    const wheelPositions: Array<[number, number]> = [
      [-1.15, 0.94],
      [1.15, 0.94],
      [-1.15, -0.94],
      [1.15, -0.94],
    ];
    const rimGeo = new THREE.TorusGeometry(0.46, 0.08, 10, 20);
    const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.18, 12);
    hubGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of wheelPositions) {
      const wheelGrp = new THREE.Group();
      wheelGrp.position.set(wx, 0.54, wz);
      const rim = new THREE.Mesh(rimGeo, ironMat);
      const woodDisk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.4, 0.1, 16).rotateX(Math.PI / 2),
        darkWoodMat,
      );
      const hub = new THREE.Mesh(hubGeo, goldMat);
      wheelGrp.add(rim, woodDisk, hub);
      group.add(wheelGrp);
    }

    // 5. Twisted torsion skein drum
    const torsionDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 1.64, 14).rotateX(Math.PI / 2),
      ropeMat,
    );
    torsionDrum.position.set(-0.35, 0.96, 0);
    group.add(torsionDrum);

    // 6. Pivoting laminated throwing arm + iron-banded bucket cup
    armPivot.position.set(-0.35, 0.96, 0);
    const spar = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.18, 0.2), woodMat);
    spar.position.set(-1.1, 0.12, 0);
    const cup = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.01, 0),
          new THREE.Vector2(0.32, 0.06),
          new THREE.Vector2(0.44, 0.28),
          new THREE.Vector2(0.38, 0.3),
        ],
        16,
      ),
      darkWoodMat,
    );
    cup.position.set(-2.38, 0.14, 0);
    const cupBand = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 18).rotateX(Math.PI / 2), ironMat);
    cupBand.position.set(-2.38, 0.4, 0);
    armPivot.add(spar, cup, cupBand);
    armPivot.rotation.z = -0.58;
    group.add(armPivot);
  } else if (launcherType === "trebuchet") {
    // 1. Base timber skids grounded at y=0
    const skidGeo = new THREE.BoxGeometry(4.2, 0.28, 0.34);
    const skidL = new THREE.Mesh(skidGeo, darkWoodMat);
    skidL.position.set(0, 0.14, 1.05);
    const skidR = new THREE.Mesh(skidGeo, darkWoodMat);
    skidR.position.set(0, 0.14, -1.05);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 2.1), woodMat);
    deck.position.set(0, 0.32, 0);
    group.add(skidL, skidR, deck);

    // 2. Tall A-frame trestle struts (4 angled timbers)
    const strutGeo = new THREE.BoxGeometry(0.24, 3.6, 0.24);
    const configs: Array<[number, number, number]> = [
      [-0.85, 1.0, -0.26],
      [0.85, 1.0, 0.26],
      [-0.85, -1.0, -0.26],
      [0.85, -1.0, 0.26],
    ];
    for (const [sx, sz, rotZ] of configs) {
      const s = new THREE.Mesh(strutGeo, woodMat);
      s.position.set(sx, 1.9, sz);
      s.rotation.z = rotZ;
      group.add(s);
    }

    // 3. Forged iron axle & gilded bearing caps
    const axle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 2.5, 14).rotateX(Math.PI / 2),
      ironMat,
    );
    axle.position.set(0, 3.45, 0);
    const capL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12).rotateX(Math.PI / 2), goldMat);
    capL.position.set(0, 3.45, 1.25);
    const capR = capL.clone();
    capR.position.z = -1.25;
    group.add(axle, capL, capR);

    // 4. Pivoting asymmetric throwing beam & hanging counterweight chest
    armPivot.position.set(0, 3.45, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 0.24), woodMat);
    beam.position.set(-1.1, 0, 0);
    const ironCollar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.32), ironMat);
    const cwBox = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.15, 1.1), ironMat);
    cwBox.position.set(1.35, -0.95, 0);
    const cwTrim = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.16), goldMat);
    cwTrim.position.set(1.35, -0.95, 0);
    armPivot.add(beam, ironCollar, cwBox, cwTrim);
    armPivot.rotation.z = -0.45;
    group.add(armPivot);
  } else {
    // Heavy Siege Slingshot: stone ballast plinth + iron-banded oak Y-fork + tension bands
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 2.2), ironMat);
    plinth.position.set(0, 0.275, 0);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.5, 14), darkWoodMat);
    trunk.position.set(0, 1.25, 0);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14), goldMat);
    collar.position.set(0, 1.7, 0);
    const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.9, 12), woodMat);
    forkL.position.set(0, 2.55, 0.62);
    forkL.rotation.x = 0.42;
    const forkR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.9, 12), woodMat);
    forkR.position.set(0, 2.55, -0.62);
    forkR.rotation.x = -0.42;
    group.add(plinth, trunk, collar, forkL, forkR);

    armPivot.position.set(0, 2.8, 0);
    const cordGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.45, 8).rotateZ(Math.PI / 2);
    const cordL = new THREE.Mesh(cordGeo, ropeMat);
    cordL.position.set(-0.65, 0.1, 0.55);
    cordL.rotation.y = 0.38;
    const cordR = new THREE.Mesh(cordGeo, ropeMat);
    cordR.position.set(-0.65, 0.1, -0.55);
    cordR.rotation.y = -0.38;
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.56), darkWoodMat);
    pouch.position.set(-1.35, 0.1, 0);
    armPivot.add(cordL, cordR, pouch);
    group.add(armPivot);
  }

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return { group, armPivot };
}

export const SiegeViewport3D: React.FC<{
  compactHero?: boolean;
  initialKingdom?: KingdomId;
}> = ({ compactHero = false, initialKingdom = "royal_kingdom" }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [kingdomId, setKingdomId] = useState<KingdomId>(initialKingdom);
  const [launcherId, setLauncherId] = useState<LauncherId>("trebuchet");
  const [projectileId, setProjectileId] = useState<ProjectileId>("fireball");
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("hero3d");
  const [explodeFactor, setExplodeFactor] = useState<number>(0);
  const [launchAngle, setLaunchAngle] = useState<number>(40);
  const [launchPower, setLaunchPower] = useState<number>(76);
  const [hudOpen, setHudOpen] = useState<boolean>(!compactHero);
  const [blocksIntact, setBlocksIntact] = useState<number>(17);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Refs bridging React controls into stable single-init WebGL loop
  const stateRef = useRef({
    kingdomId,
    launcherId,
    projectileId,
    cameraPreset,
    explodeFactor,
    launchAngle,
    launchPower,
    cameraTransitionActive: false,
    fireQueued: false,
    resetQueued: false,
    rebuildLauncherQueued: false,
    rebuildEnvQueued: false,
  });

  useEffect(() => {
    stateRef.current.explodeFactor = explodeFactor;
  }, [explodeFactor]);
  useEffect(() => {
    stateRef.current.launchAngle = launchAngle;
  }, [launchAngle]);
  useEffect(() => {
    stateRef.current.launchPower = launchPower;
  }, [launchPower]);
  useEffect(() => {
    stateRef.current.projectileId = projectileId;
  }, [projectileId]);
  useEffect(() => {
    stateRef.current.cameraPreset = cameraPreset;
    stateRef.current.cameraTransitionActive = true;
  }, [cameraPreset]);
  useEffect(() => {
    stateRef.current.launcherId = launcherId;
    stateRef.current.rebuildLauncherQueued = true;
  }, [launcherId]);
  useEffect(() => {
    stateRef.current.kingdomId = kingdomId;
    stateRef.current.rebuildEnvQueued = true;
  }, [kingdomId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key.toLowerCase() === "h") setHudOpen((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError("WebGL 3D context is unavailable on this device.");
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      200,
    );
    const startPreset = CAMERA_PRESETS[stateRef.current.cameraPreset];
    camera.position.set(...startPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...startPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 6;
    controls.maxDistance = 40;
    controls.addEventListener("start", () => {
      stateRef.current.cameraTransitionActive = false;
    });

    // Mandatory studio environment map via PMREMGenerator + RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm directional key light + cool HemisphereLight fill + subtle rim light
    const keyLight = new THREE.DirectionalLight(0xffe3a8, 2.3);
    keyLight.position.set(14, 22, 12);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x9bc4e8, 0x3b3328, 0.85);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x7aa8d6, 0.7);
    rimLight.position.set(-14, 10, -14);
    scene.add(rimLight);

    // Shared procedural PBR material library
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const disposables: Array<{ dispose: () => void }> = [envTex];
    const matMap: Record<MaterialId, THREE.MeshStandardMaterial> = {
      wood: new THREE.MeshStandardMaterial({
        map: createMaterialTexture("wood", 0, maxAniso),
        roughness: 0.84,
        metalness: 0.04,
      }),
      stone: new THREE.MeshStandardMaterial({
        map: createMaterialTexture("stone", 0, maxAniso),
        roughness: 0.9,
        metalness: 0.05,
      }),
      red_brick: new THREE.MeshStandardMaterial({
        map: createMaterialTexture("red_brick", 0, maxAniso),
        roughness: 0.86,
        metalness: 0.02,
      }),
      metal: new THREE.MeshStandardMaterial({
        map: createMaterialTexture("metal", 0, maxAniso),
        roughness: 0.28,
        metalness: 0.88,
      }),
      ice: new THREE.MeshStandardMaterial({
        map: createMaterialTexture("ice", 0, maxAniso),
        roughness: 0.14,
        metalness: 0.08,
        transparent: true,
        opacity: 0.86,
      }),
      glass: new THREE.MeshStandardMaterial({
        map: createMaterialTexture("glass", 0, maxAniso),
        roughness: 0.08,
        metalness: 0.12,
        transparent: true,
        opacity: 0.72,
      }),
      crystal: new THREE.MeshStandardMaterial({
        map: createMaterialTexture("crystal", 0, maxAniso),
        emissive: new THREE.Color(0x2d68a8),
        emissiveIntensity: 0.65,
        roughness: 0.18,
        metalness: 0.35,
      }),
    };
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4b2e18, roughness: 0.88, metalness: 0.04 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.24, metalness: 0.92 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xa68a5c, roughness: 0.95, metalness: 0.0 });
    const slateMat = new THREE.MeshStandardMaterial({ color: 0x313a46, roughness: 0.72, metalness: 0.18 });
    const bannerMat = new THREE.MeshStandardMaterial({ color: 0x9e2f24, roughness: 0.75, metalness: 0.05, side: THREE.DoubleSide });
    disposables.push(...Object.values(matMap), darkWoodMat, goldMat, ropeMat, slateMat, bannerMat);

    // Outdoor terrain extending smoothly into horizon fog (no boxed indoor wall!)
    const terrainGeo = new THREE.PlaneGeometry(160, 160);
    terrainGeo.rotateX(-Math.PI / 2);
    const terrainMat = new THREE.MeshStandardMaterial({
      roughness: 0.92,
      metalness: 0.03,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);
    disposables.push(terrainGeo, terrainMat);

    // Flat siege causeway terrace slightly elevated (0.04 on Y to avoid Z-fighting)
    const causewayGeo = new THREE.BoxGeometry(28, 0.16, 7.5);
    const causewayMat = new THREE.MeshStandardMaterial({ color: 0x52514c, roughness: 0.88, metalness: 0.05 });
    const causeway = new THREE.Mesh(causewayGeo, causewayMat);
    causeway.position.set(0, 0.08, 0);
    causeway.receiveShadow = true;
    scene.add(causeway);
    disposables.push(causewayGeo, causewayMat);

    // Natural perimeter boulders instanced along background ridge (InstancedMesh for >20 repeated items)
    const rockGeo = new THREE.DodecahedronGeometry(1.1, 1);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x4f5258, roughness: 0.92, metalness: 0.05 });
    const rockCount = 28;
    const rocksInstanced = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const dummy = new THREE.Object3D();
    const rockColor = new THREE.Color();
    for (let i = 0; i < rockCount; i++) {
      const angle = (i / rockCount) * Math.PI * 1.4 - Math.PI * 0.7;
      const dist = 22 + (i % 4) * 6;
      dummy.position.set(Math.sin(angle) * dist, 0.4 + (i % 3) * 0.35, -Math.abs(Math.cos(angle)) * dist - 6);
      const sx = 1.4 + (i % 5) * 0.65;
      const sy = 1.0 + (i % 4) * 0.85;
      const sz = 1.3 + (i % 3) * 0.5;
      dummy.scale.set(sx, sy, sz);
      dummy.rotation.set(0.2 * i, 0.7 * i, 0);
      dummy.updateMatrix();
      rocksInstanced.setMatrixAt(i, dummy.matrix);
      rockColor.setHSL(0.08, 0.08, 0.28 + (i % 4) * 0.05);
      rocksInstanced.setColorAt(i, rockColor);
    }
    rocksInstanced.instanceMatrix.needsUpdate = true;
    if (rocksInstanced.instanceColor) rocksInstanced.instanceColor.needsUpdate = true;
    rocksInstanced.computeBoundingSphere();
    scene.add(rocksInstanced);
    disposables.push(rockGeo, rockMat);

    // Soft radial contact shadow planes under launcher & fortress
    const shadowTex = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    });
    const launcherShadow = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 4.2).rotateX(-Math.PI / 2), shadowMat);
    launcherShadow.position.set(-7.8, 0.175, 0);
    const castleShadow = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 6.2).rotateX(-Math.PI / 2), shadowMat);
    castleShadow.position.set(6.8, 0.175, 0);
    scene.add(launcherShadow, castleShadow);
    disposables.push(shadowTex, shadowMat);

    // Curved panoramic backdrop panel behind arena showing the generated 4K kingdom illustration
    const backdropGeo = new THREE.CylinderGeometry(48, 48, 28, 32, 1, true, Math.PI * 0.62, Math.PI * 0.76);
    const backdropMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false });
    const backdropMesh = new THREE.Mesh(backdropGeo, backdropMat);
    backdropMesh.position.set(0, 10.5, 0);
    scene.add(backdropMesh);
    disposables.push(backdropGeo, backdropMat);

    const texLoader = new THREE.TextureLoader();

    const applyKingdomEnvironment = (kId: KingdomId) => {
      const env = KINGDOM_ENVIRONMENTS.find((k) => k.id === kId) || KINGDOM_ENVIRONMENTS[0];
      scene.background = new THREE.Color(env.fogHex);
      scene.fog = new THREE.FogExp2(env.fogHex, env.fogDensity);
      keyLight.color.set(env.keyLightHex);
      hemiLight.color.set(env.hemiSkyHex);
      hemiLight.groundColor.set(env.hemiGroundHex);

      if (terrainMat.map) terrainMat.map.dispose();
      terrainMat.map = createGroundTexture(env.groundHex, env.groundTrimHex, maxAniso);
      terrainMat.needsUpdate = true;

      texLoader.load(env.imageUrl, (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        if (backdropMat.map) backdropMat.map.dispose();
        backdropMat.map = t;
        backdropMat.needsUpdate = true;
      });
    };
    applyKingdomEnvironment(stateRef.current.kingdomId);

    // Launcher holder
    const launcherHolder = new THREE.Group();
    launcherHolder.position.set(-7.8, 0.16, 0);
    scene.add(launcherHolder);
    let activeArmPivot: THREE.Group | null = null;

    const rebuildLauncher = (lId: LauncherId) => {
      while (launcherHolder.children.length > 0) {
        launcherHolder.remove(launcherHolder.children[0]);
      }
      const built = buildCompositeLauncher3D(lId, matMap.wood, darkWoodMat, matMap.metal, goldMat, ropeMat);
      launcherHolder.add(built.group);
      activeArmPivot = built.armPivot;
    };
    rebuildLauncher(stateRef.current.launcherId);

    // Modular Destructible 3D Castle (17 independent physics blocks + animated flag)
    const castleGroup = new THREE.Group();
    scene.add(castleGroup);
    let castleBlocks: Block3D[] = [];
    let flagMesh: THREE.Mesh | null = null;

    const buildCastle3D = () => {
      while (castleGroup.children.length > 0) {
        castleGroup.remove(castleGroup.children[0]);
      }
      castleBlocks = [];
      const cx = 6.8;
      const baseY = 0.16;

      const addBlock = (
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        d: number,
        matId: MaterialId,
        shape: "box" | "cone" = "box",
      ) => {
        const geo = shape === "cone" ? new THREE.ConeGeometry(w * 0.65, h, 4) : new THREE.BoxGeometry(w, h, d);
        if (shape === "cone") geo.rotateY(Math.PI / 4);
        const mesh = new THREE.Mesh(geo, shape === "cone" ? slateMat : matMap[matId]);
        mesh.position.set(cx + x, baseY + y + h / 2, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        castleGroup.add(mesh);

        const explodeDir = new THREE.Vector3(x * 0.65, y * 0.45 + 0.4, z * 0.8);
        castleBlocks.push({
          mesh,
          basePos: mesh.position.clone(),
          explodeDir,
          vel: new THREE.Vector3(),
          angVel: new THREE.Vector3(),
          dynamic: false,
          materialId: matId,
          halfW: w / 2,
          halfH: h / 2,
          halfD: d / 2,
          hp: matId === "metal" ? 180 : matId === "stone" ? 120 : 80,
          destroyed: false,
        });
      };

      // Outer curtain defensive wall (left bastion)
      addBlock(-3.2, 0, 0, 0.9, 1.3, 2.2, "stone");
      addBlock(-3.2, 1.3, 0, 0.9, 1.1, 2.2, "red_brick");

      // Main keep tier 1: twin stone pillars + stained glass window + arcane crystal core
      addBlock(-1.1, 0, 0, 0.72, 2.2, 1.8, "stone");
      addBlock(1.1, 0, 0, 0.72, 2.2, 1.8, "stone");
      addBlock(0, 0, 0, 1.1, 1.3, 1.1, "crystal");
      addBlock(0, 2.2, 0, 3.2, 0.42, 2.1, "wood");

      // Main keep tier 2: red brick pillars + glass + metal lintel
      addBlock(-0.95, 2.62, 0, 0.64, 1.9, 1.6, "red_brick");
      addBlock(0.95, 2.62, 0, 0.64, 1.9, 1.6, "red_brick");
      addBlock(0, 2.62, 0, 0.95, 1.35, 0.4, "glass");
      addBlock(0, 4.52, 0, 2.8, 0.4, 1.9, "metal");
      addBlock(0, 4.92, 0, 2.6, 1.75, 2.4, "stone", "cone");

      // Right watchtower wing (ice + stone + wood)
      addBlock(2.75, 0, 0, 0.65, 2.1, 1.6, "stone");
      addBlock(4.35, 0, 0, 0.65, 2.1, 1.6, "stone");
      addBlock(3.55, 0, 0, 0.85, 1.4, 1.1, "ice");
      addBlock(3.55, 2.1, 0, 2.45, 0.4, 1.8, "wood");
      addBlock(3.55, 2.5, 0, 2.2, 1.5, 2.0, "wood", "cone");

      // Heraldic castle banner pole & cloth
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 8), goldMat);
      pole.position.set(cx + 3.55, baseY + 4.8, 0);
      flagMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.62, 6, 2), bannerMat);
      flagMesh.position.set(cx + 4.15, baseY + 5.45, 0);
      castleGroup.add(pole, flagMesh);

      setBlocksIntact(castleBlocks.length);
    };
    buildCastle3D();

    // Active 3D projectile sphere + glowing point light
    const projMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0xe86a28, emissive: 0xff5511, emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.3 }),
    );
    projMesh.visible = false;
    projMesh.castShadow = true;
    scene.add(projMesh);

    const projLight = new THREE.PointLight(0xff8030, 0, 12);
    scene.add(projLight);

    const projState = {
      active: false,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      life: 0,
    };

    const fire3DProjectile = () => {
      const spec = PROJECTILE_SPECS.find((p) => p.id === stateRef.current.projectileId) || PROJECTILE_SPECS[0];
      const mat = projMesh.material as THREE.MeshStandardMaterial;
      mat.color.set(spec.colorHex);
      mat.emissive.set(spec.emissiveHex);
      mat.emissiveIntensity = spec.emissiveHex === "#000000" ? 0 : 0.85;
      projLight.color.set(spec.colorHex);
      projLight.intensity = spec.emissiveHex === "#000000" ? 0 : 4.5;

      const rad = (stateRef.current.launchAngle * Math.PI) / 180;
      const speed = 11.5 + (stateRef.current.launchPower / 100) * 11.5;

      projState.pos.set(-7.3, 2.5, 0);
      projState.vel.set(Math.cos(rad) * speed, Math.sin(rad) * speed, 0);
      projState.active = true;
      projState.life = 0;
      projMesh.position.copy(projState.pos);
      projMesh.visible = true;

      if (activeArmPivot) activeArmPivot.rotation.z = 0.72;
      siegeAudio.playLaunch(spec.id);
    };

    // Pre-warm shaders once on GPU devices
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let currentExplode = 0;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      // Apply queued rebuilds
      if (stateRef.current.rebuildLauncherQueued) {
        stateRef.current.rebuildLauncherQueued = false;
        rebuildLauncher(stateRef.current.launcherId);
      }
      if (stateRef.current.rebuildEnvQueued) {
        stateRef.current.rebuildEnvQueued = false;
        applyKingdomEnvironment(stateRef.current.kingdomId);
      }
      if (stateRef.current.resetQueued) {
        stateRef.current.resetQueued = false;
        projState.active = false;
        projMesh.visible = false;
        projLight.intensity = 0;
        buildCastle3D();
      }
      if (stateRef.current.fireQueued) {
        stateRef.current.fireQueued = false;
        fire3DProjectile();
      }

      // Smooth exponential camera preset transition
      if (stateRef.current.cameraTransitionActive) {
        const preset = CAMERA_PRESETS[stateRef.current.cameraPreset];
        _v1.set(...preset.pos);
        _v2.set(...preset.target);
        const alpha = 1 - Math.exp(-5.5 * dt);
        camera.position.lerp(_v1, alpha);
        controls.target.lerp(_v2, alpha);
        if (camera.position.distanceTo(_v1) < 0.08 && controls.target.distanceTo(_v2) < 0.08) {
          stateRef.current.cameraTransitionActive = false;
        }
      }

      // Smoothly damp exploded view separation
      currentExplode = THREE.MathUtils.damp(currentExplode, stateRef.current.explodeFactor, 6.5, dt);

      // Launcher arm spring return
      if (activeArmPivot) {
        activeArmPivot.rotation.z = THREE.MathUtils.damp(activeArmPivot.rotation.z, -0.52, 4.5, dt);
      }

      // Gentle banner wave
      if (flagMesh) {
        flagMesh.rotation.y = Math.sin(elapsed * 3.8) * 0.18;
      }

      // Step 3D projectile ballistics & collision against castle blocks
      if (projState.active) {
        projState.life += dt;
        projState.vel.y -= 13.5 * dt;
        projState.pos.addScaledVector(projState.vel, dt);
        projMesh.position.copy(projState.pos);
        projMesh.rotation.z -= dt * 7;
        projLight.position.copy(projState.pos);

        if (projState.pos.y < 0.6) {
          projState.pos.y = 0.6;
          projState.vel.y *= -0.35;
          projState.vel.x *= 0.65;
        }

        // Check sphere-vs-box collision with modular castle blocks
        for (const b of castleBlocks) {
          if (b.destroyed) continue;
          const dx = Math.abs(projState.pos.x - b.mesh.position.x);
          const dy = Math.abs(projState.pos.y - b.mesh.position.y);
          const dz = Math.abs(projState.pos.z - b.mesh.position.z);
          if (dx < b.halfW + 0.55 && dy < b.halfH + 0.55 && dz < b.halfD + 0.55) {
            siegeAudio.playImpact(b.materialId, true);
            // Trigger dynamic 3D blast scatter across nearby blocks
            for (const target of castleBlocks) {
              if (target.destroyed) continue;
              const dist = target.mesh.position.distanceTo(projState.pos);
              if (dist < 4.2) {
                target.dynamic = true;
                const falloff = 1 - dist / 4.5;
                target.vel.set(
                  (target.mesh.position.x - projState.pos.x) * 3.4 * falloff + projState.vel.x * 0.25,
                  3.2 * falloff + Math.random() * 2.5,
                  (Math.random() - 0.5) * 4.5 * falloff,
                );
                target.angVel.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
                target.hp -= 140 * falloff;
                if (target.hp <= 0) {
                  target.destroyed = true;
                }
              }
            }
            projState.vel.multiplyScalar(0.35);
            setBlocksIntact(castleBlocks.filter((cb) => !cb.destroyed).length);
            break;
          }
        }

        if (projState.life > 4.2 || projState.pos.x > 26) {
          projState.active = false;
          projMesh.visible = false;
          projLight.intensity = 0;
        }
      }

      // Update castle block positions (exploded view when intact, gravity tumble when struck)
      for (const b of castleBlocks) {
        if (b.dynamic) {
          b.vel.y -= 14.5 * dt;
          b.mesh.position.addScaledVector(b.vel, dt);
          b.mesh.rotation.x += b.angVel.x * dt;
          b.mesh.rotation.y += b.angVel.y * dt;
          b.mesh.rotation.z += b.angVel.z * dt;
          const floorY = 0.16 + b.halfH * 0.6;
          if (b.mesh.position.y < floorY) {
            b.mesh.position.y = floorY;
            b.vel.y *= -0.25;
            b.vel.x *= 0.72;
            b.vel.z *= 0.72;
            b.angVel.multiplyScalar(0.75);
          }
        } else {
          b.mesh.position.copy(b.basePos).addScaledVector(b.explodeDir, currentExplode * 1.45);
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    const onResize = () => {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError("WebGL rendering context paused.");
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-[#0B0F14] p-8 text-center">
        <div>
          <p className="font-display text-lg text-[#D4AF37]">3D Viewport Unavailable</p>
          <p className="mt-2 text-sm text-[#9A968E]">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0B0F14]">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Minimal Top-Left Scene Spec Header (zero backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 rounded-lg border border-[#D4AF37]/30 bg-[#0B0F14]/90 px-4 py-2.5">
        <p className="font-display text-sm font-semibold tracking-wide text-[#E8DCC4]">
          3D Siege Asset Stage
        </p>
        <p className="mt-0.5 text-xs text-[#9A968E] tabular-nums">
          Drag to orbit · Scroll to zoom · {blocksIntact}/17 blocks intact
        </p>
      </div>

      {/* Collapsible Unified Bottom Control Dock (solid/rgba surface, no backdrop-filter) */}
      <div className="pointer-events-none absolute right-0 bottom-4 left-0 z-10 flex flex-col items-center px-4">
        <button
          type="button"
          onClick={() => setHudOpen((v) => !v)}
          className="pointer-events-auto mb-1.5 flex items-center gap-1.5 rounded-md border border-[#D4AF37]/35 bg-[#121821]/95 px-3 py-1 text-xs font-medium text-[#E8DCC4] transition-colors hover:border-[#D4AF37] whitespace-nowrap shrink-0"
        >
          {hudOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          {hudOpen ? "Hide Controls" : "Show Controls"}
        </button>

        {hudOpen && (
          <div className="pointer-events-auto w-full max-w-[940px] rounded-xl border border-[#D4AF37]/30 bg-[#0E141C]/95 p-3.5 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              {/* Kingdom selector */}
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {KINGDOM_ENVIRONMENTS.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setKingdomId(k.id)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      kingdomId === k.id
                        ? "bg-[#D4AF37] text-[#0B0F14]"
                        : "bg-[#1C2633] text-[#E8DCC4] hover:bg-[#263344]"
                    }`}
                  >
                    {k.name}
                  </button>
                ))}
              </div>

              {/* Camera presets */}
              <div className="flex items-center gap-1">
                {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setCameraPreset(p)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      cameraPreset === p
                        ? "border border-[#D4AF37] bg-[#263344] text-[#D4AF37]"
                        : "bg-[#161E29] text-[#9A968E] hover:text-[#E8DCC4]"
                    }`}
                  >
                    {CAMERA_PRESETS[p].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
              {/* Launcher & Projectile pickers */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Select medieval launcher"
                  value={launcherId}
                  onChange={(e) => setLauncherId(e.target.value as LauncherId)}
                  className="rounded-md border border-white/15 bg-[#161E29] px-2.5 py-1.5 text-xs text-[#E8DCC4] focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="catapult">Wooden Catapult</option>
                  <option value="trebuchet">Counterweight Trebuchet</option>
                  <option value="slingshot">Heavy Siege Slingshot</option>
                </select>

                <select
                  aria-label="Select projectile"
                  value={projectileId}
                  onChange={(e) => setProjectileId(e.target.value as ProjectileId)}
                  className="rounded-md border border-white/15 bg-[#161E29] px-2.5 py-1.5 text-xs text-[#E8DCC4] focus:border-[#D4AF37] focus:outline-none"
                >
                  {PROJECTILE_SPECS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sliders: Exploded View, Angle, Power */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#E8DCC4]">
                <label className="flex items-center gap-2">
                  <span className="text-[#9A968E]">Explode</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={explodeFactor}
                    onChange={(e) => setExplodeFactor(Number(e.target.value))}
                    className="w-20 accent-[#D4AF37]"
                  />
                </label>
                <label className="flex items-center gap-2 tabular-nums">
                  <span className="text-[#9A968E]">Angle {launchAngle}°</span>
                  <input
                    type="range"
                    min={18}
                    max={68}
                    value={launchAngle}
                    onChange={(e) => setLaunchAngle(Number(e.target.value))}
                    className="w-20 accent-[#D4AF37]"
                  />
                </label>
                <label className="flex items-center gap-2 tabular-nums">
                  <span className="text-[#9A968E]">Power {launchPower}%</span>
                  <input
                    type="range"
                    min={35}
                    max={100}
                    value={launchPower}
                    onChange={(e) => setLaunchPower(Number(e.target.value))}
                    className="w-20 accent-[#D4AF37]"
                  />
                </label>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    stateRef.current.fireQueued = true;
                  }}
                  className="flex items-center gap-1.5 rounded-md bg-[#C84B31] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#DC5A3F] whitespace-nowrap shrink-0"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  Launch Shot
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExplodeFactor(0);
                    stateRef.current.resetQueued = true;
                  }}
                  className="flex items-center gap-1.5 rounded-md border border-white/15 bg-[#1C2633] px-3 py-1.5 text-xs font-medium text-[#E8DCC4] transition-colors hover:border-[#D4AF37] whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Castle
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
