"use client";

import { useState, useTransition } from "react";
import { crearUsuarioAccion, cambiarActivoAccion, claveTemporalAccion } from "../../app/admin/usuarios/actions";

const campo = "w-full rounded border border-beige bg-white px-3 py-2 text-sm";
const boton = "rounded border border-beige px-3 py-1.5 text-xs text-coffee disabled:opacity-60";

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
        <p className="rounded bg-red-50 p-2 text-sm text-red-700" role="alert">{error}</p>
      ) : null}

      {aviso ? (
        <div className="rounded border border-honey bg-honey/20 p-3 text-sm text-coffee">
          <p className="font-bold">{aviso.texto}</p>
          <p className="mt-1">Clave temporal (se muestra solo una vez):</p>
          <p className="mt-1 select-all rounded bg-white p-2 font-mono text-base">{aviso.clave}</p>
          <p className="mt-1 text-xs">Pasasela por un medio privado. En su primer ingreso tendra que cambiarla.</p>
        </div>
      ) : null}

      <form onSubmit={crear} className="space-y-3 rounded border border-beige bg-white p-4">
        <h2 className="font-serif text-lg text-forest">Agregar persona</h2>
        <div>
          <label htmlFor="u-nombre" className="mb-1 block text-sm text-coffee">Nombre</label>
          <input id="u-nombre" className={campo} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </div>
        <div>
          <label htmlFor="u-correo" className="mb-1 block text-sm text-coffee">Correo</label>
          <input id="u-correo" type="email" className={campo} value={correo} onChange={(e) => setCorreo(e.target.value)} />
        </div>
        <div>
          <label htmlFor="u-rol" className="mb-1 block text-sm text-coffee">Rol</label>
          <select id="u-rol" className={campo} value={rol} onChange={(e) => setRol(e.target.value)}>
            <option value="staff">Personal</option>
            <option value="admin">Administrador</option>
          </select>
        </div>
        <button type="submit" disabled={cargando} className="w-full rounded bg-forest px-4 py-2 text-sm font-bold text-cream disabled:opacity-60">
          {cargando ? "Guardando..." : "Crear y generar clave temporal"}
        </button>
      </form>

      <div className="space-y-2">
        {usuarios.map((u) => (
          <div key={u.id} className="rounded border border-beige bg-white p-3 text-sm text-coffee">
            <p className="font-bold">
              {u.name}
              {u.id === yoId ? " (tu)" : ""}
            </p>
            <p>{u.email}</p>
            <p className="text-xs">
              {u.role === "admin" ? "Administrador" : "Personal"} | {u.active ? "Activo" : "DESACTIVADO"}
              {u.must_change_password ? " | debe cambiar su clave" : ""} | creado {u.creado}
            </p>
            {u.id !== yoId ? (
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" disabled={cargando} className={boton} onClick={() => cambiarActivo(u, !u.active)}>
                  {u.active ? "Desactivar" : "Activar"}
                </button>
                <button type="button" disabled={cargando} className={boton} onClick={() => nuevaClave(u)}>
                  Clave temporal nueva
                </button>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
