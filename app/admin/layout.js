import AdminShell from "../../components/admin/AdminShell";
import TutorialFlotante from "../../components/admin/TutorialFlotante";
import { obtenerSesion } from "../../lib/auth";
import { cargarAvisos } from "../../lib/services/avisos";

export const metadata = {
  title: "Admin | Elixir Natural",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }) {
  const ses = await obtenerSesion();
  let avisos = [];
  if (ses) {
    try { avisos = await cargarAvisos(); } catch (e) { avisos = []; }
  }
  return <div className="tema-admin"><AdminShell rol={ses ? ses.role : null} nombre={ses ? ses.name : ""} avisos={avisos}>{children}</AdminShell>{ses ? <TutorialFlotante /> : null}</div>;
}
