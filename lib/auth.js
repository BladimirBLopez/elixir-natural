import { cookies } from "next/headers";
import { COOKIE_NAME, DURACION_SEGUNDOS, firmarSesion, verificarSesion } from "./session";

export async function iniciarSesion(usuario) {
  const token = await firmarSesion(usuario);
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_SEGUNDOS,
  });
}

export async function cerrarSesion() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export async function obtenerSesion() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return await verificarSesion(token);
}
