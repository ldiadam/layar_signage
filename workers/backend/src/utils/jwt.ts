import type { AuthSession } from "../types";

async function importKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    {
      name: "HMAC",
      hash: "SHA-256"
    },
    false,
    ["sign", "verify"]
  );
}

function base64url(buffer: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function uint8ArrayFromString(value: string) {
  return new TextEncoder().encode(value);
}

export async function signJwt(payload: Omit<AuthSession, "exp">, secret: string, ttlSeconds: number) {
  const header = { alg: "HS256", typ: "JWT" };
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const body: AuthSession = { ...payload, exp };
  const headerEncoded = base64url(uint8ArrayFromString(JSON.stringify(header)));
  const payloadEncoded = base64url(uint8ArrayFromString(JSON.stringify(body)));
  const toSign = `${headerEncoded}.${payloadEncoded}`;
  const key = await importKey(secret);
  const signature = await crypto.subtle.sign("HMAC", key, uint8ArrayFromString(toSign));
  const signatureEncoded = base64url(signature);
  return `${toSign}.${signatureEncoded}`;
}

export async function verifyJwt(token: string, secret: string): Promise<AuthSession | null> {
  const [headerSegment, payloadSegment, signatureSegment] = token.split(".");
  if (!headerSegment || !payloadSegment || !signatureSegment) {
    return null;
  }

  const toVerify = `${headerSegment}.${payloadSegment}`;
  const key = await importKey(secret);
  const signatureBytes = Uint8Array.from(atob(signatureSegment.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));
  const isValid = await crypto.subtle.verify("HMAC", key, signatureBytes, uint8ArrayFromString(toVerify));
  if (!isValid) {
    return null;
  }

  const payloadJson = decodeURIComponent(
    atob(payloadSegment.replace(/-/g, "+").replace(/_/g, "/"))
      .split("")
      .map((char) => `%${(`00${char.charCodeAt(0).toString(16)}`).slice(-2)}`)
      .join("")
  );
  const payload = JSON.parse(payloadJson) as AuthSession;
  if (payload.exp < Math.floor(Date.now() / 1000)) {
    return null;
  }

  return payload;
}
