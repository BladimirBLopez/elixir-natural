"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { cambiarClaveAccion } from "../../app/admin/cambiar-clave/actions";

const esquema = z
  .object({
    actual: z.string().min(1, "Escribe tu clave actual"),
    nueva: z.string().min(10, "La clave nueva debe tener al menos 10 caracteres"),
    repetir: z.string().min(1, "Repite la clave nueva"),
  })
  .refine((d) => d.nueva === d.repetir, {
    message: "Las dos claves nuevas no son iguales",
    path: ["repetir"],
  });

const campo = "w-full rounded border border-beige bg-white px-3 py-2 text-sm";

export default function CambiarClaveForm({ esTemporal }) {
  const [error, setError] = useState("");
  const [cargando, iniciar] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(esquema),
    defaultValues: { actual: "", nueva: "", repetir: "" },
  });

  function alEnviar(datos) {
    setError("");
    iniciar(async () => {
      const r = await cambiarClaveAccion(datos);
      if (r && r.error) setError(r.error);
    });
  }

  return (
    <form onSubmit={handleSubmit(alEnviar)} className="space-y-3 rounded border border-beige bg-white p-4" noValidate>
      <div>
        <label htmlFor="actual" className="mb-1 block text-sm text-coffee">{esTemporal === false ? "Clave actual" : "Clave actual (la temporal)"}</label>
        <input id="actual" type="password" autoComplete="current-password" className={campo} {...register("actual")} />
        {errors.actual ? <p className="mt-1 text-xs text-red-700">{errors.actual.message}</p> : null}
      </div>

      <div>
        <label htmlFor="nueva" className="mb-1 block text-sm text-coffee">Clave nueva (minimo 10 caracteres)</label>
        <input id="nueva" type="password" autoComplete="new-password" className={campo} {...register("nueva")} />
        {errors.nueva ? <p className="mt-1 text-xs text-red-700">{errors.nueva.message}</p> : null}
      </div>

      <div>
        <label htmlFor="repetir" className="mb-1 block text-sm text-coffee">Repite la clave nueva</label>
        <input id="repetir" type="password" autoComplete="new-password" className={campo} {...register("repetir")} />
        {errors.repetir ? <p className="mt-1 text-xs text-red-700">{errors.repetir.message}</p> : null}
      </div>

      <button
        type="submit"
        disabled={cargando}
        className="w-full rounded bg-forest px-4 py-2 text-sm font-bold text-cream disabled:opacity-60"
      >
        {cargando ? "Guardando..." : "Guardar clave nueva"}
      </button>

      {error ? (
        <p className="rounded bg-red-50 p-2 text-sm text-red-700" role="alert">{error}</p>
      ) : null}
    </form>
  );
}
