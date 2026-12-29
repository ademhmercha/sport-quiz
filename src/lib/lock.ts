const COOKIE = "eleve_lock";

function secret(): string {
  return (
    process.env.APP_SECRET ||
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}:${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return toBase64Url(new Uint8Array(sig));
}

export async function createLockToken(seanceId: string, userId: string): Promise<string> {
  const payload = `${seanceId}.${userId}`;
  return `${payload}.${await hmac(payload)}`;
}

export async function readLockToken(token?: string): Promise<{ seanceId: string; userId: string } | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [seanceId, userId, sig] = parts;
  const expected = await hmac(`${seanceId}.${userId}`);
  if (sig.length !== expected.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  if (diff !== 0) return null;
  return { seanceId, userId };
}

export const LOCK_COOKIE = COOKIE;
