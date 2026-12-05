import { neon } from "@neondatabase/serverless";

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DB-001: falta DATABASE_URL");
  return neon(url);
}
