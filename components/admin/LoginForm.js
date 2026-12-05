"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { iniciarSesionAccion } from "../../app/admin/login/actions";

const esquema = z.object({
  correo: z.string().min(1, "Escribe tu correo").email("El correo no es valido"),
  clave: z.string().min(1, "Escribe tu clave"),
});

const campo = "w-full rounded border border-beige bg-white px-3 py-2 text-sm";

export default function LoginForm() {
  const [error, setError] = useState("");
  const [cargando, iniciar] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(esquema), defaultValues: { correo: "", clave: "" } });

  function alEnviar(datos) {
    setError("");
    iniciar(async () => {
      const r = await iniciarSesionAccion(datos);
      if (r && r.error) setError(r.error);
    });
  }

  return (
    <form onSubmit={handleSubmit(alEnviar)} className="space-y-3 rounded border border-beige bg-white p-4" noValidate>
      <div>
        <label htmlFor="correo" className="mb-1 block text-sm text-coffee">Correo</label>
        <input id="correo" type="email" autoComplete="username" className={campo} {...register("correo")} />
        {errors.correo ? <p className="mt-1 text-xs text-red-700">{errors.correo.message}</p> : null}
      </div>

      <div>
        <label htmlFor="clave" className="mb-1 block text-sm text-coffee">Clave</label>
        <input id="clave" type="password" autoComplete="current-password" className={campo} {...register("clave")} />
        {errors.clave ? <p className="mt-1 text-xs text-red-700">{errors.clave.message}</p> : null}
      </div>

      <button
        type="submit"
        disabled={cargando}
        className="w-full rounded bg-forest px-4 py-2 text-sm font-bold text-cream disabled:opacity-60"
      >
        {cargando ? "Entrando..." : "Entrar"}
      </button>

      {error ? (
        <p className="rounded bg-red-50 p-2 text-sm text-red-700" role="alert">{error}</p>
      ) : null}
    </form>
  );
}
