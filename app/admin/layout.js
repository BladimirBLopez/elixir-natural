import AdminShell from "../../components/admin/AdminShell";
import { obtenerSesion } from "../../lib/auth";

export const metadata = {
  title: "Admin | Elixir Natural",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }) {
  const ses = await obtenerSesion();
  return <div className="tema-admin"><AdminShell rol={ses ? ses.role : null} nombre={ses ? ses.name : ""}>{children}</AdminShell></div>;
}
