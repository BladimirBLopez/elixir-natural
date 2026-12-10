"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { mostrarSeccionAccion } from "../../app/admin/productos/orden-inicio/actions";

export default function SeccionVisible({ id, visible }) {
  const [on, setOn] = useState(visible);
  const [error, setError] = useState("");
  const [pendiente, iniciar] = useTransition();
  const router = useRouter();

  const cambiar = () =>
    iniciar(async () => {
      setError("");
      const r = await mostrarSeccionAccion({ id, visible: !on });
      if (r?.error) return setError(r.error);
      setOn(!on);
      router.refresh();
    });

  return (
    <div className="rounded-2xl border border-beige-dark bg-white p-4">
      <button type="button" role="switch" aria-checked={on} onClick={cambiar} disabled={pendiente} className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left text-coffee disabled:opacity-60">
        <span className="text-sm font-medium">{on ? "Visible en la tienda" : "Oculta en la tienda"}</span>
        <span className={"flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition " + (on ? "justify-end bg-forest" : "justify-start bg-beige-dark")}>
          <span className="h-5 w-5 rounded-full bg-white shadow" />
        </span>
      </button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
