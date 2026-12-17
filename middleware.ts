import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "cachrist_admin_session";

const PUBLIC_PATHS = ["/", "/about", "/products", "/contact"];

function isPublicPath(pathname: string): boolean {
  if (pathname === "/login") return true;
  if (pathname.startsWith("/api/upload")) return true;
  return PUBLIC_PATHS.some(
    (publicPath) => pathname === publicPath || pathname.startsWith(`${publicPath}/`),
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSessionCookie = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  // The marketing website is public; only admin routes require a session.
  if (isPublicPath(pathname) || hasSessionCookie) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  // Static assets and the upload route (which returns its own JSON 401)
  // are excluded; middleware only guards app routes.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|images/|api/upload).*)"],
};
