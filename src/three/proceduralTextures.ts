import * as THREE from "three";
import { MaterialId } from "../data/siegeData";

export type DamageStage = 0 | 1 | 2; // 0 = Normal, 1 = Slightly Damaged, 2 = Heavily Damaged

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawCracks(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stage: DamageStage,
  crackColor: string,
  highlightColor: string,
  seed: number,
) {
  if (stage === 0) return;
  const rand = seededRandom(seed + stage * 97);
  const branches = stage === 1 ? 5 : 14;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (let i = 0; i < branches; i++) {
    let x = w * (0.15 + rand() * 0.7);
    let y = h * (0.15 + rand() * 0.7);
    const steps = stage === 1 ? 5 : 9;
    let angle = rand() * Math.PI * 2;

    // Subtle highlight edge
    ctx.beginPath();
    ctx.moveTo(x + 1.5, y + 1.5);
    const pts: Array<[number, number]> = [[x, y]];
    for (let s = 0; s < steps; s++) {
      angle += (rand() - 0.5) * 1.1;
      const len = (stage === 1 ? 14 : 22) + rand() * 20;
      x += Math.cos(angle) * len;
      y += Math.sin(angle) * len;
      pts.push([x, y]);
      ctx.lineTo(x + 1.5, y + 1.5);
    }
    ctx.strokeStyle = highlightColor;
    ctx.lineWidth = stage === 1 ? 1.5 : 2.5;
    ctx.stroke();

    // Primary dark fissure
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let p = 1; p < pts.length; p++) {
      ctx.lineTo(pts[p][0], pts[p][1]);
    }
    ctx.strokeStyle = crackColor;
    ctx.lineWidth = stage === 1 ? 2 : 3.6;
    ctx.stroke();
  }

  // Heavy stage chipped corners / rubble scars
  if (stage === 2) {
    ctx.fillStyle = "rgba(10, 10, 12, 0.65)";
    for (let c = 0; c < 4; c++) {
      const cx = rand() * w;
      const cy = rand() * h;
      const r = 8 + rand() * 14;
      ctx.beginPath();
      ctx.moveTo(cx - r, cy - r * 0.4);
      ctx.lineTo(cx + r * 0.3, cy - r);
      ctx.lineTo(cx + r, cy + r * 0.5);
      ctx.lineTo(cx - r * 0.4, cy + r);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

export function renderMaterialCanvas(
  canvas: HTMLCanvasElement,
  materialId: MaterialId,
  stage: DamageStage,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const rand = seededRandom(materialId.length * 131 + 17);

  ctx.clearRect(0, 0, w, h);

  if (materialId === "wood") {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#8B633D");
    grad.addColorStop(0.5, "#6F4C2D");
    grad.addColorStop(1, "#553820");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Horizontal planks
    const plankCount = 4;
    const plankH = h / plankCount;
    for (let p = 0; p < plankCount; p++) {
      const y = p * plankH;
      ctx.fillStyle = p % 2 === 0 ? "rgba(255,220,170,0.06)" : "rgba(0,0,0,0.09)";
      ctx.fillRect(0, y, w, plankH);

      // Wood grain fibers
      for (let g = 0; g < 18; g++) {
        ctx.strokeStyle = g % 3 === 0 ? "rgba(38,22,10,0.28)" : "rgba(182,135,84,0.16)";
        ctx.lineWidth = 1 + rand() * 1.5;
        ctx.beginPath();
        const gy = y + rand() * plankH;
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(w * 0.33, gy + (rand() - 0.5) * 6, w * 0.66, gy + (rand() - 0.5) * 6, w, gy);
        ctx.stroke();
      }

      // Plank seam
      ctx.fillStyle = "#2A1A0E";
      ctx.fillRect(0, y, w, 2.5);

      // Forged iron nail heads
      const nailX = [w * 0.08, w * 0.92];
      for (const nx of nailX) {
        ctx.fillStyle = "#2B2D30";
        ctx.beginPath();
        ctx.arc(nx, y + plankH * 0.5, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#7D828A";
        ctx.beginPath();
        ctx.arc(nx - 1.2, y + plankH * 0.5 - 1.2, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawCracks(ctx, w, h, stage, "#1F1208", "rgba(218, 178, 126, 0.55)", 11);
  } else if (materialId === "stone") {
    ctx.fillStyle = "#48494D";
    ctx.fillRect(0, 0, w, h);

    const rows = 4;
    const cols = 3;
    const rh = h / rows;
    const cw = w / cols;

    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : cw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + offset + 3;
        const by = r * rh + 3;
        const bw = cw - 6;
        const bh = rh - 6;

        const shade = Math.floor(110 + rand() * 34);
        const warm = Math.floor(rand() * 8);
        ctx.fillStyle = `rgb(${shade + warm}, ${shade + 2}, ${shade - 2})`;
        ctx.fillRect(bx, by, bw, bh);

        // Chiseled top highlight & bottom shadow
        ctx.fillStyle = "rgba(255,255,255,0.14)";
        ctx.fillRect(bx, by, bw, 3);
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.fillRect(bx, by + bh - 4, bw, 4);

        // Surface pitting speckles
        for (let s = 0; s < 16; s++) {
          ctx.fillStyle = rand() > 0.5 ? "rgba(20,20,24,0.2)" : "rgba(220,220,215,0.12)";
          ctx.fillRect(bx + rand() * bw, by + rand() * bh, 2 + rand() * 3, 2);
        }
      }
    }
    drawCracks(ctx, w, h, stage, "#1A1B1E", "rgba(225,225,230,0.35)", 23);
  } else if (materialId === "red_brick") {
    ctx.fillStyle = "#A99E8D"; // Lime mortar
    ctx.fillRect(0, 0, w, h);

    const rows = 6;
    const cols = 4;
    const rh = h / rows;
    const cw = w / cols;

    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : cw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + offset + 3;
        const by = r * rh + 3;
        const bw = cw - 6;
        const bh = rh - 6;

        const red = Math.floor(126 + rand() * 36);
        const grn = Math.floor(52 + rand() * 20);
        const blu = Math.floor(40 + rand() * 14);
        ctx.fillStyle = `rgb(${red}, ${grn}, ${blu})`;
        ctx.fillRect(bx, by, bw, bh);

        ctx.fillStyle = "rgba(255,205,175,0.14)";
        ctx.fillRect(bx, by, bw, 2.5);
        ctx.fillStyle = "rgba(25,8,5,0.26)";
        ctx.fillRect(bx, by + bh - 3, bw, 3);
      }
    }
    drawCracks(ctx, w, h, stage, "#2B110D", "rgba(235,190,170,0.35)", 37);
  } else if (materialId === "metal") {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#6E7680");
    grad.addColorStop(0.45, "#4E555E");
    grad.addColorStop(0.7, "#656D78");
    grad.addColorStop(1, "#3B4048");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Anisotropic brushed metal strokes
    for (let i = 0; i < 120; i++) {
      ctx.strokeStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)";
      ctx.lineWidth = 1;
      const y = rand() * h;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Beveled plate border
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Forged corner & perimeter rivets
    const rivets = [
      [20, 20], [w / 2, 20], [w - 20, 20],
      [20, h - 20], [w / 2, h - 20], [w - 20, h - 20],
    ];
    for (const [rx, ry] of rivets) {
      ctx.fillStyle = "#26292E";
      ctx.beginPath();
      ctx.arc(rx + 1.5, ry + 1.5, 6.5, 0, Math.PI * 2);
      ctx.fill();
      const rg = ctx.createRadialGradient(rx - 2, ry - 2, 1, rx, ry, 6.5);
      rg.addColorStop(0, "#B8C0CA");
      rg.addColorStop(1, "#454B54");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(rx, ry, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    drawCracks(ctx, w, h, stage, "#1B1E23", "rgba(225,235,245,0.55)", 51);
  } else if (materialId === "ice") {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#B9E8FA");
    grad.addColorStop(0.5, "#74BEDC");
    grad.addColorStop(1, "#468CB0");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Specular glacial facets
    ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.65, 0);
    ctx.lineTo(w * 0.25, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Trapped frost bubbles
    for (let b = 0; b < 30; b++) {
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 1.5 + rand() * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = "rgba(240,252,255,0.5)";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    drawCracks(ctx, w, h, stage, "#EBFBFF", "rgba(35, 85, 118, 0.5)", 67);
  } else if (materialId === "glass") {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#CFE7EB");
    grad.addColorStop(0.4, "#8EB8C0");
    grad.addColorStop(1, "#6C98A3");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Diagonal window reflection streaks
    ctx.fillStyle = "rgba(255,255,255,0.38)";
    ctx.beginPath();
    ctx.moveTo(w * 0.12, 0);
    ctx.lineTo(w * 0.34, 0);
    ctx.lineTo(w * 0.08, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Medieval diamond leaded cames
    ctx.strokeStyle = "#30383E";
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    drawCracks(ctx, w, h, stage, "#FFFFFF", "rgba(22, 42, 48, 0.55)", 83);
  } else if (materialId === "crystal") {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#233F6B");
    grad.addColorStop(0.5, "#3E70B3");
    grad.addColorStop(1, "#1D2F52");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Faceted crystal planes
    ctx.fillStyle = "rgba(148, 212, 255, 0.22)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.55, 0);
    ctx.lineTo(w * 0.85, h * 0.5);
    ctx.lineTo(w * 0.35, h);
    ctx.lineTo(0, h * 0.65);
    ctx.closePath();
    ctx.fill();

    // Luminous internal arcane veins
    ctx.strokeStyle = "rgba(182, 232, 255, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.15, h * 0.85);
    ctx.lineTo(w * 0.48, h * 0.52);
    ctx.lineTo(w * 0.84, h * 0.18);
    ctx.moveTo(w * 0.48, h * 0.52);
    ctx.lineTo(w * 0.3, h * 0.15);
    ctx.stroke();

    // Antique gold border filigree
    ctx.strokeStyle = "#C9A45C";
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    drawCracks(ctx, w, h, stage, "#D8F4FF", "rgba(16, 26, 48, 0.7)", 99);
  }
}

export function createMaterialTexture(
  materialId: MaterialId,
  stage: DamageStage,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  renderMaterialCanvas(canvas, materialId, stage);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createGroundTexture(groundHex: string, trimHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = groundHex;
    ctx.fillRect(0, 0, 512, 512);
    const rand = seededRandom(409);

    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.09)";
      const x = rand() * 512;
      const y = rand() * 512;
      ctx.fillRect(x, y, 4 + rand() * 14, 3 + rand() * 8);
    }
    // Subtle stone flagstones / terrain striations
    ctx.strokeStyle = trimHex;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, "rgba(0, 0, 0, 0.58)");
    grad.addColorStop(0.55, "rgba(0, 0, 0, 0.24)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
