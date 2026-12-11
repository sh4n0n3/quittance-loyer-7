const COOKIE_NAME = "quittance_session";

export const config = {
  matcher: ["/quittance.html"],
};

function parseCookies(cookieHeader = "") {
  return cookieHeader.split(";").reduce((acc, part) => {
    const idx = part.indexOf("=");
    if (idx === -1) return acc;
    acc[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
    return acc;
  }, {});
}

function toBase64Url(bytes) {
  let str = "";
  for (const b of bytes) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function isValidSession(token, secret) {
  if (!token || !secret) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payload, sig] = parts;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signatureBytes = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, enc.encode(payload))
  );
  const expectedSig = toBase64Url(signatureBytes);

  if (!timingSafeEqualStr(sig, expectedSig)) return false;

  try {
    const jsonStr = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const decoded = JSON.parse(jsonStr);
    return Boolean(
      decoded &&
        decoded.auth === true &&
        typeof decoded.exp === "number" &&
        decoded.exp > Date.now()
    );
  } catch {
    return false;
  }
}

export default async function middleware(request) {
  const secret = process.env.SESSION_SECRET;
  const cookies = parseCookies(request.headers.get("cookie") || "");

  if (!(await isValidSession(cookies[COOKIE_NAME], secret))) {
    return Response.redirect(new URL("/", request.url), 302);
  }

  return fetch(request);
}
