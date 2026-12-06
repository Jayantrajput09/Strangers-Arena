/** SHA-256 hash of a password (with salt). Falls back if SubtleCrypto unavailable. */
export async function hashPassword(password) {
  const data = `stranger-arena::v1::${password}`;

  if (typeof crypto !== "undefined" && crypto.subtle?.digest) {
    try {
      const encoder = new TextEncoder();
      const buf = await crypto.subtle.digest("SHA-256", encoder.encode(data));
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    } catch {
      /* fall through to fallback */
    }
  }

  // Non-secure-context fallback (dev only). Still not plaintext.
  let h = 0;
  for (let i = 0; i < data.length; i++) {
    h = (h << 5) - h + data.charCodeAt(i);
    h |= 0;
  }
  return `fb_${Math.abs(h).toString(16)}_${data.length}`;
}

export function uid(prefix = "u") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}