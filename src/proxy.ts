import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/auth/session";
import { canAccessPortal, type Portal } from "@/lib/permissions";

const publicPaths = ["/", "/login", "/setup", "/api/health"];

function getPortal(pathname: string): Portal | null {
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/staff")) return "staff";
  if (pathname.startsWith("/customer")) return "customer";
  return null;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (publicPaths.some((path) => pathname === path)) {
    return NextResponse.next();
  }

  const portal = getPortal(pathname);
  if (!portal) return NextResponse.next();

  const token = request.cookies.get("petora_session")?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  try {
    const session = await verifySessionToken(token);
    if (!canAccessPortal(session.permissions, portal)) {
      return NextResponse.redirect(
        new URL("/login?error=forbidden", request.url),
      );
    }
  } catch {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/staff/:path*", "/customer/:path*"],
};
