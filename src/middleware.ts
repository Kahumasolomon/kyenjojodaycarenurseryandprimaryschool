import { NextResponse, type NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  
  // Protect all /admin routes EXCEPT the login page
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    // Check for the new Phase 2 cookie
    const hasCookie = req.cookies.has("lc_session");
    
    if (!hasCookie) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};