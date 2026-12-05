import bcrypt from "bcryptjs";

export async function hashClave(clave) {
  return await bcrypt.hash(clave, 12);
}

export async function claveCorrecta(clave, hash) {
  return await bcrypt.compare(clave, hash);
}

export function validarClaveNueva(clave) {
  if (typeof clave !== "string") return "Escribe una clave";
  if (clave.length < 10) return "La clave debe tener al menos 10 caracteres";
  if (clave.length > 72) return "La clave no puede pasar de 72 caracteres";
  if (clave.toLowerCase() === "admin123") return "Esa clave no se puede usar, elige otra";
  return null;
}
