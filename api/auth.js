import crypto from "crypto";

const COOKIE_NAME = "quittance_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 jours

function signSession(secret) {
  const payload = Buffer.from(
    JSON.stringify({ auth: true, exp: Date.now() + MAX_AGE_SECONDS * 1000 })
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export default function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Méthode non autorisée" });
  }

  const expectedPassword = process.env.ACCESS_PASSWORD;
  const sessionSecret = process.env.SESSION_SECRET;

  if (!expectedPassword || !sessionSecret) {
    return res.status(500).json({ ok: false, error: "Configuration serveur incomplète" });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const password = body.password;

  if (!safeEqual(password, expectedPassword)) {
    return res.status(401).json({ ok: false, error: "Mot de passe incorrect" });
  }

  const token = signSession(sessionSecret);
  const isProd = process.env.VERCEL === "1" || process.env.NODE_ENV === "production";

  const cookieParts = [
    `${COOKIE_NAME}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${MAX_AGE_SECONDS}`,
  ];
  if (isProd) {
    cookieParts.push("Secure");
  }

  res.setHeader("Set-Cookie", cookieParts.join("; "));
  return res.status(200).json({ ok: true });
}
