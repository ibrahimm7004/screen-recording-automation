import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * OpenEMR may redirect to base URL + handoff params. Route all handoff URLs to /handoff
 * so verification runs outside the admin shell (no sidebar/header during sign-in).
 */
export function middleware(request: NextRequest) {
  const oe = request.nextUrl.searchParams.get("oe_handoff");
  const sig = request.nextUrl.searchParams.get("oe_sig");
  const path = request.nextUrl.pathname;

  if (oe && sig && !path.startsWith("/handoff")) {
    const url = request.nextUrl.clone();
    url.pathname = "/handoff";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
