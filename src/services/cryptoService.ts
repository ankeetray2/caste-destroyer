/**
 * Local demonstration password verifier using browser Web Crypto API (PBKDF2-SHA256).
 * Generates a unique 16-byte cryptographic salt per account and derives a 256-bit verifier.
 * Plaintext passwords are never stored in LocalStorage.
 */

export interface PasswordVerifier {
  saltHex: string;
  hashHex: string;
  iterations: number;
  algorithm: "PBKDF2-SHA256";
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.length % 2 === 0 ? hex : "0" + hex;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createPasswordVerifier(password: string): Promise<PasswordVerifier> {
  const iterations = 100_000;
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);

  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );

  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    256,
  );

  return {
    saltHex: bytesToHex(salt),
    hashHex: bytesToHex(new Uint8Array(derived)),
    iterations,
    algorithm: "PBKDF2-SHA256",
  };
}

export async function verifyPassword(password: string, verifier: PasswordVerifier): Promise<boolean> {
  try {
    const salt = hexToBytes(verifier.saltHex);
    const enc = new TextEncoder();
    const baseKey = await crypto.subtle.importKey(
      "raw",
      enc.encode(password),
      { name: "PBKDF2" },
      false,
      ["deriveBits"],
    );

    const derived = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: salt.buffer as ArrayBuffer,
        iterations: verifier.iterations || 100_000,
        hash: "SHA-256",
      },
      baseKey,
      256,
    );

    const candidateHex = bytesToHex(new Uint8Array(derived));
    return constantTimeEqual(candidateHex, verifier.hashHex);
  } catch {
    return false;
  }
}
