import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "chalorail_sid";
const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 100;

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function getSigningSecret(): string {
  return (
    process.env.API_GUARD_SECRET?.trim() ||
    process.env.RAPIDAPI_KEY?.trim() ||
    "chalorail-internal-session-guard-v1"
  );
}

let cachedKeyPromise: Promise<CryptoKey> | null = null;
let cachedSecret = "";

async function getHmacKey(): Promise<CryptoKey> {
  const secret = getSigningSecret();
  if (!cachedKeyPromise || cachedSecret !== secret) {
    cachedSecret = secret;
    const raw = new TextEncoder().encode(secret);
    cachedKeyPromise = globalThis.crypto.subtle.importKey(
      "raw",
      raw,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign", "verify"]
    );
  }
  return cachedKeyPromise;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/") +
      "=".repeat((4 - (input.length % 4)) % 4);
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

async function computeUaHash(ua: string): Promise<string> {
  const bytes = new TextEncoder().encode(ua || "unknown");
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return toBase64Url(new Uint8Array(digest)).slice(0, 16);
}

async function signSessionToken(ua: string): Promise<string> {
  const exp = Date.now() + SESSION_TTL_MS;
  const uaHash = await computeUaHash(ua);
  const payload = `${exp}.${uaHash}`;
  const key = await getHmacKey();
  const sig = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );
  return `${payload}.${toBase64Url(new Uint8Array(sig))}`;
}

async function verifySessionToken(
  token: string | undefined,
  ua: string
): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [expRaw, tokenUaHash, sigRaw] = parts;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;

  const expectedUaHash = await computeUaHash(ua);
  if (tokenUaHash !== expectedUaHash) return false;

  const sigBytes = fromBase64Url(sigRaw);
  if (!sigBytes) return false;

  const key = await getHmacKey();
  const sigCopy = new Uint8Array(sigBytes.length);
  sigCopy.set(sigBytes);
  return globalThis.crypto.subtle.verify(
    "HMAC",
    key,
    sigCopy.buffer,
    new TextEncoder().encode(`${expRaw}.${tokenUaHash}`)
  );
}

function isSameOriginBrowserRequest(request: NextRequest): boolean {
  const expectedHost = request.nextUrl.host;
  const secFetchSite = request.headers.get("sec-fetch-site");
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");

  if (secFetchSite && secFetchSite !== "same-origin") {
    return false;
  }

  let hasOriginProof = secFetchSite === "same-origin";

  if (origin) {
    try {
      if (new URL(origin).host !== expectedHost) return false;
      hasOriginProof = true;
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      if (new URL(referer).host !== expectedHost) return false;
      hasOriginProof = true;
    } catch {
      return false;
    }
  }

  return hasOriginProof;
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "unknown";
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  if (rateLimitStore.size > 2000) {
    for (const [k, v] of rateLimitStore.entries()) {
      if (now >= v.resetAt) rateLimitStore.delete(k);
    }
  }
  const existing = rateLimitStore.get(ip);
  if (!existing || now >= existing.resetAt) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (existing.count >= RATE_LIMIT_MAX) {
    return false;
  }
  existing.count += 1;
  return true;
}

function applySecurityHeaders(response: NextResponse, isApi: boolean) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("Referrer-Policy", "same-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );
  if (isApi) {
    response.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, private"
    );
    response.headers.set("Pragma", "no-cache");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const ua = request.headers.get("user-agent") ?? "";

  if (pathname.startsWith("/api/")) {
    if (!isSameOriginBrowserRequest(request)) {
      const denied = NextResponse.json(
        {
          ok: false,
          errorCode: "FORBIDDEN",
          message: "Direct external access is restricted.",
        },
        { status: 403 }
      );
      applySecurityHeaders(denied, true);
      return denied;
    }

    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const validToken = await verifySessionToken(token, ua);
    if (!validToken) {
      const denied = NextResponse.json(
        {
          ok: false,
          errorCode: "FORBIDDEN",
          message: "Session verification failed. Reload the page to continue.",
        },
        { status: 403 }
      );
      applySecurityHeaders(denied, true);
      return denied;
    }

    const ip = getClientIp(request);
    if (!checkRateLimit(ip)) {
      const throttled = NextResponse.json(
        {
          ok: false,
          errorCode: "RATE_LIMITED",
          message: "Too many requests. Please wait a moment and try again.",
        },
        { status: 429 }
      );
      applySecurityHeaders(throttled, true);
      return throttled;
    }

    const res = NextResponse.next();
    applySecurityHeaders(res, true);
    return res;
  }

  // Page navigation: issue or refresh HttpOnly same-origin browser session cookie.
  const res = NextResponse.next();
  applySecurityHeaders(res, false);
  const existingToken = request.cookies.get(SESSION_COOKIE)?.value;
  const isValid = await verifySessionToken(existingToken, ua);
  if (!isValid) {
    const freshToken = await signSessionToken(ua);
    res.cookies.set(SESSION_COOKIE, freshToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });
  }
  return res;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|webp|ico|css|js)$).*)",
  ],
};
