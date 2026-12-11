import crypto from "crypto";

const COOKIE_NAME = "quittance_session";

export const config = {
  matcher: ["/quittance.html"],
};

function parseCookies(cookieHeader = "") {
  return cookieHeader.split(";").reduce((acc, part) => {
    const idx = part.indexOf("=");
    if (idx === -1) return acc;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    acc[key] = val;
    return acc;
  }, {});
}

function isValidSession(token, secret) {
  if (!token || !secret) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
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

export default function middleware(request) {
  const secret = process.env.SESSION_SECRET;
  const cookieHeader = request.headers.get("cookie") || "";
  const cookies = parseCookies(cookieHeader);

  if (!isValidSession(cookies[COOKIE_NAME], secret)) {
    return new Response("Accès refusé — authentification requise", {
      status: 401,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  return new Response(null, {
    headers: { "x-middleware-next": "1" },
  });
}
