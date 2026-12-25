import "server-only";

export type TurnstileAction = "anonymous_complaint" | "case_code" | "alumni_optin";
export type TurnstileResult = "ok" | "failed" | "unavailable";

const DUMMY_PREFIX = "1x000000000000000000000000000000";

function allowedHosts(): string[] {
  const hosts = (process.env.TURNSTILE_HOSTNAMES ?? "").split(",").map((h) => h.trim()).filter(Boolean);
  try {
    hosts.push(new URL(process.env.BETTER_AUTH_URL ?? "").hostname);
  } catch {
    /* env validation reports a bad URL elsewhere */
  }
  return hosts;
}

/** Never sends remoteip: anonymous submitters' addresses are not forwarded. */
export async function verifyTurnstile(token: string, action: TurnstileAction): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return "unavailable";
  const dummy = secret.startsWith(DUMMY_PREFIX);
  if (dummy && process.env.VERCEL_ENV === "production") return "unavailable";
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const body = (await res.json()) as { success?: boolean; action?: string; hostname?: string };
    if (body.success !== true) return "failed";
    // Cloudflare's test keys do not echo a real action/hostname.
    if (!dummy && (body.action !== action || !allowedHosts().includes(body.hostname ?? ""))) return "failed";
    return "ok";
  } catch {
    return "unavailable";
  }
}
