"use client";
import { useState } from "react";
import ConfigForm from "./ConfigForm";
import UsuariosPanel from "./UsuariosPanel";
import MiCuentaPanel from "./MiCuentaPanel";
import { Store, Users, User } from "lucide-react";

const tabs = [
  { id: "tienda", label: "Tienda", icon: Store },
  { id: "usuarios", label: "Usuarios", icon: Users },
  { id: "cuenta", label: "Mi cuenta", icon: User },
];

export default function ConfigTabs({ inicial, calendarios, semanas, usuarios, yo }) {
  const [tab, setTab] = useState("tienda");

  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-xl bg-beige p-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const activo = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                activo
                  ? "bg-white text-forest shadow-sm"
                  : "text-coffee/60 hover:text-coffee"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          );
        })}
      </div>

      {tab === "tienda" && (
        <ConfigForm inicial={inicial} calendarios={calendarios} semanas={semanas} />
      )}
      {tab === "usuarios" && (
        <UsuariosPanel usuarios={usuarios} yoId={yo.id} />
      )}
      {tab === "cuenta" && (
        <MiCuentaPanel yo={yo} />
      )}
    </div>
  );
}
