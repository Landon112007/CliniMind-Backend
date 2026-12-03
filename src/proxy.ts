import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { env } from "@/config/env";

const ALLOWED_METHODS = "GET, POST, PUT, PATCH, DELETE, OPTIONS";
const ALLOWED_HEADERS = "Content-Type, Authorization, Idempotency-Key";

function applyCorsHeaders(response: NextResponse, origin: string | null) {
  const allowedOrigin =
    env.corsOrigin === "*" || !origin
      ? env.corsOrigin
      : origin === env.corsOrigin
        ? origin
        : env.corsOrigin;

  response.headers.set("Access-Control-Allow-Origin", allowedOrigin);
  response.headers.set("Access-Control-Allow-Methods", ALLOWED_METHODS);
  response.headers.set("Access-Control-Allow-Headers", ALLOWED_HEADERS);
  response.headers.set("Access-Control-Allow-Credentials", "true");
  response.headers.set("X-Content-Type-Options", "nosniff");
  return response;
}

/**
 * Next.js 16 Proxy (`proxy.ts` reemplaza al antiguo `middleware.ts`):
 * Gestiona CORS y cabeceras de seguridad para todas las rutas `/api/*`.
 */
export function proxy(request: NextRequest) {
  const origin = request.headers.get("origin");

  if (request.method === "OPTIONS") {
    const preflight = new NextResponse(null, { status: 204 });
    return applyCorsHeaders(preflight, origin);
  }

  const response = NextResponse.next();
  if (/^\/api\/v1\/(historias(?:\/|$)|auth\/(?:login|me)$)/.test(request.nextUrl.pathname)) {
    response.headers.set("Cache-Control", "no-store");
  }
  return applyCorsHeaders(response, origin);
}

export const config = {
  matcher: ["/api/:path*"],
};
