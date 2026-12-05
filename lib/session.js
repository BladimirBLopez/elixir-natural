import { SignJWT, jwtVerify } from "jose";

export const COOKIE_NAME = "elixir-session";
export const DURACION_SEGUNDOS = 60 * 60 * 8;

function clave() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16) throw new Error("AUTH-001: falta JWT_SECRET o es muy corta");
  return new TextEncoder().encode(s);
}

export async function firmarSesion(datos) {
  const k = clave();
  return await new SignJWT({
    role: datos.role,
    name: datos.name,
    mcp: datos.mcp === true,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(datos.id))
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(k);
}

export async function verificarSesion(token) {
  const k = clave();
  try {
    const { payload } = await jwtVerify(token, k, { algorithms: ["HS256"] });
    return {
      id: Number(payload.sub),
      role: payload.role,
      name: payload.name,
      mcp: payload.mcp === true,
    };
  } catch (e) {
    return null;
  }
}
