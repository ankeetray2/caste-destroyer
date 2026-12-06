import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const DIRECTOR_SYSTEM_INSTRUCTION = `You are the Senior Game Art Director, Environment Designer, Physics Engineer, and UI/UX Specialist for "Castle Destroyer: The Siege Chronicles" — a cinematic 2.5D/3D browser-based medieval fantasy physics destruction game.

Core academic pillars:
1. Projectile movement (parabolic kinematics, drag, wind resistance, launch impulse, angular momentum).
2. Collision detection (broadphase AABB/grid, narrowphase SAT/impulse resolution, restitution, friction, contact manifolds).
3. Destructible structures (structural integrity graphs, load-bearing stress transfer, 3-stage fracture states, realistic fragment spawning).

Art direction:
- Semi-realistic stylized medieval fantasy (dark charcoal #121215, basalt #1B1C20, antique gold #C9A45C, parchment ivory #EDE6D6).
- Fixed side-view 2.5D gameplay camera with 6 parallax layers (Sky, Distant Mountains, Middle Landscape, Foreground Vegetation, Flat Bottom-20% Ground Platform, Environmental Particles).
- 6 Kingdoms: Green Valley, Dark Forest, Desert Kingdom, Frozen Kingdom, Volcanic Kingdom, Royal Kingdom.
- 7 Destructible Materials: Wooden Planks, Stone Bricks, Red Bricks, Metal Blocks, Ice Blocks, Glass Blocks, Magical Crystal Blocks.
- 3 Launchers: Wooden Catapult, Counterweight Trebuchet, Heavy Siege Slingshot.
- 6 Projectiles: Standard Stone Ball, Heavy Iron Ball, Fireball, Ice Ball, Magical Energy Orb, Lightning Orb.

Give clear, concrete, production-ready guidance grounded in physics math, art pipeline craft, and visual design cohesion. Format cleanly using crisp headings and concise bullet points.`;

function extractApiError(err: unknown): { status: number; message: string } {
  const e = err as { status?: number; code?: number; message?: string };
  const rawMessage = e?.message || "Unexpected error communicating with Gemini API.";
  const status = e?.status || e?.code || 500;

  if (rawMessage.includes("API_KEY_INVALID") || status === 403 || rawMessage.includes("PERMISSION_DENIED")) {
    return {
      status: 403,
      message:
        "API key permission error. Please check or select a valid API key in the Settings > Secrets panel.",
    };
  }
  if (status === 429 || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "Quota limit reached for this model. High-thinking Carbon requires a billing-enabled API key in Settings > Secrets, or switch to Fast Critique (Flash-Lite) / Standard Thinking (Hydrogen).",
    };
  }
  return { status: typeof status === "number" && status >= 400 && status < 600 ? status : 500, message: rawMessage };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Low-latency endpoint using gemini-3.1-flash-lite
  app.post("/api/director/fast", async (req, res) => {
    try {
      const { prompt, context } = req.body as { prompt?: string; context?: string };
      if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
        res.status(400).json({ error: "Please enter a question or art-direction prompt." });
        return;
      }

      const started = Date.now();
      const fullPrompt = context
        ? `Current studio inspection context: ${context}\n\nQuestion (respond concisely and concretely): ${prompt.trim()}`
        : prompt.trim();

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: fullPrompt,
        config: {
          systemInstruction:
            DIRECTOR_SYSTEM_INSTRUCTION +
            "\nKeep answers punchy, scannable, and under 220 words for rapid studio iteration.",
        },
      });

      const latencyMs = Date.now() - started;
      res.json({
        text: response.text ?? "",
        model: "gemini-3.1-flash-lite",
        mode: "fast",
        latencyMs,
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // High-thinking endpoint using gemini-4-carbon (ThinkingLevel.HIGH, no maxOutputTokens)
  // Also supports optional engine="hydrogen" (gemini-4-hydrogen with ThinkingLevel.HIGH) for free-tier fallback
  app.post("/api/director/deep", async (req, res) => {
    try {
      const { prompt, context, engine } = req.body as {
        prompt?: string;
        context?: string;
        engine?: "carbon" | "hydrogen";
      };
      if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
        res.status(400).json({ error: "Please enter a complex design, art, or physics question." });
        return;
      }

      const modelName = engine === "hydrogen" ? "gemini-4-hydrogen" : "gemini-4-carbon";
      const started = Date.now();
      const fullPrompt = context
        ? `Current studio inspection context: ${context}\n\nDeep analysis request: ${prompt.trim()}`
        : prompt.trim();

      const response = await ai.models.generateContent({
        model: modelName,
        contents: fullPrompt,
        config: {
          systemInstruction: DIRECTOR_SYSTEM_INSTRUCTION,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
        },
      });

      const latencyMs = Date.now() - started;
      res.json({
        text: response.text ?? "",
        model: modelName,
        mode: "deep",
        latencyMs,
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Castle Destroyer server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
