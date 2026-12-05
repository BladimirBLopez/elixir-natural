"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const esquema = z.object({
  correo: z.string().min(1, "Escribe tu correo").email("El correo no es valido"),
  clave: z.string().min(6, "La clave debe tener al menos 6 caracteres"),
});

const campo = "w-full rounded border border-beige bg-white px-3 py-2 text-sm";

export default function LoginForm() {
  const [enviado, setEnviado] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(esquema), defaultValues: { correo: "", clave: "" } });

  function alEnviar() {
    setEnviado(true);
    reset({ correo: "", clave: "" });
  }

  return (
    <form onSubmit={handleSubmit(alEnviar)} className="space-y-3 rounded border border-beige bg-white p-4" noValidate>
      <div className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-coffee">
        <p className="font-bold">NO FUNCIONAL: esta pantalla no inicia sesion.</p>
        <p>El ingreso real se hace mas adelante (Fase B).</p>
      </div>

      <div>
        <label htmlFor="correo" className="mb-1 block text-sm text-coffee">Correo</label>
        <input id="correo" type="email" autoComplete="off" className={campo} {...register("correo")} />
        {errors.correo ? <p className="mt-1 text-xs text-red-700">{errors.correo.message}</p> : null}
      </div>

      <div>
        <label htmlFor="clave" className="mb-1 block text-sm text-coffee">Clave</label>
        <input id="clave" type="password" autoComplete="off" className={campo} {...register("clave")} />
        {errors.clave ? <p className="mt-1 text-xs text-red-700">{errors.clave.message}</p> : null}
      </div>

      <button type="submit" className="w-full rounded bg-forest px-4 py-2 text-sm font-bold text-cream">
        Entrar
      </button>

      {enviado ? (
        <p className="rounded bg-honey/20 p-2 text-sm text-coffee">
          Datos con formato correcto, pero NO FUNCIONAL: todavia no se inicia sesion.
        </p>
      ) : null}
    </form>
  );
}
