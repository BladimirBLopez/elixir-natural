"use client";

import { useState, useTransition } from "react";
import { crearUsuarioAccion, cambiarActivoAccion, claveTemporalAccion } from "../../app/admin/usuarios/actions";
import { Boton, Etiqueta } from "./ui";

const campo =
  "min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-forest/40";

export default function UsuariosPanel({ usuarios, yoId }) {
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [rol, setRol] = useState("staff");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState(null);
  const [cargando, iniciar] = useTransition();

  function crear(e) {
    e.preventDefault();
    setError("");
    setAviso(null);
    iniciar(async () => {
      const r = await crearUsuarioAccion({ nombre: nombre, correo: correo, rol: rol });
      if (r && r.error) {
        setError(r.error);
        return;
      }
      setAviso({ texto: "Usuario creado: " + r.correo, clave: r.clave });
      setNombre("");
      setCorreo("");
    });
  }

  function cambiarActivo(u, activo) {
    setError("");
    setAviso(null);
    iniciar(async () => {
      const r = await cambiarActivoAccion({ id: u.id, activo: activo });
      if (r && r.error) setError(r.error);
    });
  }

  function nuevaClave(u) {
    if (!window.confirm("Se cambia la clave de " + u.name + " por una temporal. Seguro?")) return;
    setError("");
    setAviso(null);
    iniciar(async () => {
      const r = await claveTemporalAccion({ id: u.id });
      if (r && r.error) {
        setError(r.error);
        return;
      }
      setAviso({ texto: "Clave temporal para " + r.correo, clave: r.clave });
    });
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>
      ) : null}

      {aviso ? (
        <div className="rounded-2xl border border-honey bg-honey/20 p-4 text-sm text-coffee">
          <p className="font-bold">{aviso.texto}</p>
          <p className="mt-1">Clave temporal (se muestra solo una vez):</p>
          <p className="mt-2 select-all rounded-xl bg-white p-3 font-mono text-base">{aviso.clave}</p>
          <p className="mt-2 text-sm">Pasala por un medio privado. En su primer ingreso tendra que cambiarla.</p>
        </div>
      ) : null}

      <form onSubmit={crear} className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
        <h2 className="text-base font-semibold text-forest">Agregar persona</h2>
        <div>
          <label htmlFor="u-nombre" className="mb-1 block text-sm font-medium text-forest">Nombre</label>
          <input id="u-nombre" className={campo} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </div>
        <div>
          <label htmlFor="u-correo" className="mb-1 block text-sm font-medium text-forest">Correo</label>
          <input id="u-correo" type="email" className={campo} value={correo} onChange={(e) => setCorreo(e.target.value)} />
        </div>
        <div>
          <label htmlFor="u-rol" className="mb-1 block text-sm font-medium text-forest">Rol</label>
          <select id="u-rol" className={campo} value={rol} onChange={(e) => setRol(e.target.value)}>
            <option value="staff">Personal</option>
            <option value="admin">Administrador</option>
          </select>
        </div>
        <Boton type="submit" className="w-full" disabled={cargando}>
          {cargando ? "Guardando..." : "Crear y generar clave temporal"}
        </Boton>
      </form>

      <div className="space-y-3">
        {usuarios.map((u) => (
          <div key={u.id} className="rounded-2xl border border-beige-dark bg-white p-4 text-sm text-coffee shadow-sm">
            <p className="font-semibold text-forest">
              {u.name}
              {u.id === yoId ? " (tu cuenta)" : ""}
            </p>
            <p className="break-all">{u.email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Etiqueta>{u.role === "admin" ? "Administrador" : "Personal"}</Etiqueta>
              {u.active ? (
                <Etiqueta clase="bg-emerald-50 text-emerald-800" punto="bg-emerald-600">Activo</Etiqueta>
              ) : (
                <Etiqueta clase="bg-red-50 text-red-800" punto="bg-red-600">Desactivado</Etiqueta>
              )}
              {u.must_change_password ? (
                <Etiqueta clase="bg-amber-50 text-amber-900" punto="bg-amber-500">Debe cambiar su clave</Etiqueta>
              ) : null}
            </div>
            <p className="mt-2 text-sm text-coffee/70">Creado {u.creado}</p>
            {u.id !== yoId ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <Boton variante={u.active ? "peligroSuave" : "secundario"} disabled={cargando} onClick={() => cambiarActivo(u, !u.active)}>
                  {u.active ? "Desactivar" : "Activar"}
                </Boton>
                <Boton variante="secundario" disabled={cargando} onClick={() => nuevaClave(u)}>
                  Clave temporal nueva
                </Boton>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
