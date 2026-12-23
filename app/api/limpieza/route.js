import { anularVencidos } from "../../../lib/services/vencidos";

export const dynamic = "force-dynamic";

// La llama Vercel una vez al dia (vercel.json). No recibe ni muestra datos
export async function GET() {
  await anularVencidos();
  return new Response("ok", { headers: { "Cache-Control": "no-store" } });
}
