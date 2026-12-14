"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { mostrarSeccionAccion } from "../../app/admin/productos/orden-inicio/actions";

export default function SwitchSeccion({ id, visible, nombre }) {
  const router = useRouter();
  const [on, setOn] = useState(visible);
  const [pend, start] = useTransition();

  useEffect(() => setOn(visible), [visible]);

  function cambiar() {
    if (pend) return;
    const nuevo = !on;
    setOn(nuevo);
    start(async () => {
      const r = await mostrarSeccionAccion({ id, visible: nuevo });
      if (r && r.error) {
        setOn(!nuevo);
        toast.error(r.error);
        return;
      }
      toast.success(nuevo ? "Sección visible en la tienda" : "Sección oculta de la tienda");
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={(on ? "Ocultar " : "Mostrar ") + nombre}
      title={on ? "Visible. Toca para ocultar" : "Oculta. Toca para mostrar"}
      onClick={cambiar}
      disabled={pend}
      className="flex h-11 w-14 shrink-0 items-center justify-center disabled:opacity-60"
    >
      <span className={"flex h-7 w-12 items-center rounded-full p-1 transition " + (on ? "justify-end bg-forest" : "justify-start bg-beige-dark")}>
        <span className="h-5 w-5 rounded-full bg-white shadow" />
      </span>
    </button>
  );
}
