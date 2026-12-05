import { NextResponse } from "next/server";
import { COOKIE_NAME, verificarSesion } from "./lib/session";

export async function middleware(req) {
  const ruta = req.nextUrl.pathname;
  if (ruta === "/admin/login" || ruta.startsWith("/admin/login/")) {
    return NextResponse.next();
  }
  const esApi = ruta.startsWith("/api/admin");

  let ses = null;
  try {
    const token = req.cookies.get(COOKIE_NAME)?.value;
    if (token) ses = await verificarSesion(token);
  } catch (e) {
    ses = null;
  }

  if (!ses) {
    if (esApi) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (ses.mcp && !ruta.startsWith("/admin/cambiar-clave")) {
    if (esApi) return NextResponse.json({ error: "Debes cambiar tu clave" }, { status: 403 });
    const url = req.nextUrl.clone();
    url.pathname = "/admin/cambiar-clave";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
