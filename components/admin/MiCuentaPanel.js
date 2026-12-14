"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { cambiarMisDatosAccion, cambiarMiClaveAccion } from "../../app/admin/configuracion/actions";
import { Boton } from "./ui";

const campo =
  "mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base md:text-sm text-coffee focus:outline-none focus:ring-2 focus:ring-forest/40";
const caja = "space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm";

export default function MiCuentaPanel({ yo }) {
  const router = useRouter();
  const [nombre, setNombre] = useState(yo.name || "");
  const [email, setEmail] = useState(yo.email || "");
  const [claveActual, setClaveActual] = useState("");
  const [claveNueva, setClaveNueva] = useState("");
  const [claveConfirm, setClaveConfirm] = useState("");
  const [pend, start] = useTransition();

  function guardarDatos(e) {
    e.preventDefault();
    if (!nombre.trim()) return toast.error("El nombre no puede estar vacio");
    start(async () => {
      const r = await cambiarMisDatosAccion({ nombre: nombre.trim(), email: email.trim() });
      if (r?.error) return toast.error(r.error);
      toast.success("Datos actualizados");
      router.refresh();
    });
  }

  function guardarClave(e) {
    e.preventDefault();
    if (!claveActual) return toast.error("Escribe tu clave actual");
    if (claveNueva.length < 6) return toast.error("La clave nueva debe tener al menos 10 caracteres");
    if (claveNueva !== claveConfirm) return toast.error("Las claves no coinciden");
    start(async () => {
      const r = await cambiarMiClaveAccion({ claveActual, claveNueva });
      if (r?.error) return toast.error(r.error);
      toast.success("Clave cambiada");
      setClaveActual("");
      setClaveNueva("");
      setClaveConfirm("");
    });
  }

  return (
    <div className="space-y-4">
      <form onSubmit={guardarDatos} className={caja}>
        <p className="text-sm font-semibold text-forest">Mis datos</p>
        <label className="block text-sm text-coffee">
          Nombre
          <input className={campo} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </label>
        <label className="block text-sm text-coffee">
          Correo
          <input className={campo} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <Boton type="submit" className="w-full sm:w-auto" disabled={pend}>
          {pend ? "Guardando..." : "Guardar datos"}
        </Boton>
      </form>

      <form onSubmit={guardarClave} className={caja}>
        <p className="text-sm font-semibold text-forest">Cambiar clave</p>
        <label className="block text-sm text-coffee">
          Clave actual
          <input className={campo} type="password" value={claveActual} onChange={(e) => setClaveActual(e.target.value)} />
        </label>
        <label className="block text-sm text-coffee">
          Clave nueva
          <input className={campo} type="password" value={claveNueva} onChange={(e) => setClaveNueva(e.target.value)} />
        </label>
        <label className="block text-sm text-coffee">
          Repetir clave nueva
          <input className={campo} type="password" value={claveConfirm} onChange={(e) => setClaveConfirm(e.target.value)} />
        </label>
        <Boton type="submit" className="w-full sm:w-auto" disabled={pend}>
          {pend ? "Guardando..." : "Cambiar clave"}
        </Boton>
      </form>

      <div className="rounded-xl bg-beige p-3 text-sm text-coffee/70">
        <p>Rol: <strong className="text-forest">{yo.role === "admin" ? "Administrador" : "Personal"}</strong></p>
      </div>
    </div>
  );
}
