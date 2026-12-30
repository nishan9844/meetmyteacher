import { resolveMx } from "node:dns/promises";

// Basic format check. This alone does NOT prove the email exists.
export function isValidEmailFormat(email) {
  return typeof email === "string" && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

const cache = new Map();
const cacheTtl = 10 * 60 * 1000;

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      const timer = setTimeout(() => reject(new Error("DNS timeout")), ms);
      timer.unref?.();
    }),
  ]);
}

// Real proof of ownership happens through the OTP. This check only rejects
// domains that cannot receive mail at all (for example, no MX record).
export async function hasMailDomain(email) {
  if (!isValidEmailFormat(email)) return false;
  const domain = email.slice(email.lastIndexOf("@") + 1).toLowerCase();
  const cached = cache.get(domain);
  if (cached && cached.expiresAt > Date.now()) return cached.valid;

  let valid = false;
  try {
    const records = await withTimeout(resolveMx(domain), 5000);
    valid = Array.isArray(records) && records.some((record) => record.exchange);
  } catch {
    valid = false;
  }
  cache.set(domain, { valid, expiresAt: Date.now() + cacheTtl });
  return valid;
}
