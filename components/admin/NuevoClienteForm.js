"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { crearClienteAccion } from "../../app/admin/clientes/actions";
import { cls } from "./form-ui";

export default function NuevoClienteForm() {
  const router = useRouter();
  const [pendiente, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [permitido, setPermitido] = useState("no");

  function enviar(e) {
    e.preventDefault();
    startTransition(async () => {
      const r = await crearClienteAccion({ name, phone, address, permitido });
      if (!r?.ok) {
        toast.error(r?.error || "No se pudo crear el cliente.");
        return;
      }
      toast.success("Cliente creado");
      router.push("/admin/clientes");
      router.refresh();
    });
  }

  return (
    <form onSubmit={enviar} className="mx-auto max-w-xl space-y-4 rounded-2xl border border-beige-dark bg-white p-5">
      <label className="block text-sm font-medium text-forest">
        Nombre
        <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} className={cls(false) + " mt-1"} />
      </label>
      <label className="block text-sm font-medium text-forest">
        Celular
        <input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel" className={cls(false) + " mt-1"} />
        <span className="mt-1 block text-xs font-normal text-coffee/70">Celular de Bolivia de 8 dígitos.</span>
      </label>
      <label className="block text-sm font-medium text-forest">
        Dirección (opcional)
        <input value={address} onChange={(e) => setAddress(e.target.value)} maxLength={200} className={cls(false) + " mt-1"} />
      </label>

      <fieldset>
        <legend className="text-sm font-medium text-forest">Permiso para pagar después</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {[["no", "No"], ["si", "Sí"]].map(([value, label]) => (
            <button type="button" key={value} onClick={() => setPermitido(value)} className={"min-h-[48px] rounded-xl border text-sm font-semibold " + (permitido === value ? "border-forest bg-forest text-white" : "border-beige-dark bg-white text-coffee")}>
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={() => router.push("/admin/clientes")} className="min-h-[48px] flex-1 rounded-xl border border-beige-dark px-4 text-sm font-semibold text-coffee">Cancelar</button>
        <button type="submit" disabled={pendiente} className="min-h-[48px] flex-[2] rounded-xl bg-forest px-4 text-sm font-semibold text-white disabled:opacity-60">
          {pendiente ? "Guardando..." : "Crear cliente"}
        </button>
      </div>
    </form>
  );
}
