const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashPassword(password: string, salt: string) {
  const data = encoder.encode(`${salt}:${password}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return `${salt}:${toHex(hash)}`;
}

export async function verifyPassword(password: string, stored: string) {
  const parts = stored.split(":");
  if (parts.length !== 2) {
    return false;
  }
  const [salt] = parts;
  const computed = await hashPassword(password, salt);
  return computed === stored;
}

export function generateSalt() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
