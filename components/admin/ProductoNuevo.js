"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { crearProductoAccion } from "../../app/admin/productos/crear-actions";

const campo = "mt-1 w-full rounded-lg border border-beige-dark bg-white px-3 py-2 text-sm";
const num = (x) => Number(String(x).replace(",", "."));
const vacia = () => ({ label: "", price: "", cost: "", minStock: "" });

export default function ProductoNuevo({ categories }) {
  const router = useRouter();
  const [pend, start] = useTransition();
  const [f, setF] = useState({ name: "", category: categories[0] ? String(categories[0].id) : "", description: "", coldChain: false });
  const [vs, setVs] = useState([vacia()]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setV = (n, k) => (e) => setVs(vs.map((v, i) => (i === n ? { ...v, [k]: e.target.value } : v)));

  function crear() {
    start(async () => {
      const r = await crearProductoAccion({
        name: f.name,
        category: Number(f.category),
        description: f.description,
        coldChain: f.coldChain,
        variants: vs.map((v) => ({ label: v.label, price: num(v.price), cost: num(v.cost || 0), min_stock: num(v.minStock || 0) })),
      });
      if (r && r.error) { toast.error(r.error); return; }
      toast.success("Producto creado como borrador");
      router.push("/admin/productos/" + r.id);
    });
  }

  return (
    <div className="max-w-2xl space-y-4">
      <label className="block text-sm font-medium text-forest">Nombre
        <input className={campo} value={f.name} onChange={set("name")} />
      </label>
      <label className="block text-sm font-medium text-forest">Categoria
        <select className={campo} value={f.category} onChange={set("category")}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className="block text-sm font-medium text-forest">Descripcion
        <textarea rows={3} className={campo} value={f.description} onChange={set("description")} />
      </label>
      <label className="flex items-center gap-2 text-sm text-coffee">
        <input type="checkbox" checked={f.coldChain} onChange={(e) => setF({ ...f, coldChain: e.target.checked })} /> Cadena de frio
      </label>
      <p className="text-sm font-semibold text-forest">Presentaciones</p>
      {vs.map((v, n) => (
        <div key={n} className="space-y-2 rounded-xl border border-beige-dark bg-white p-3">
          <label className="block text-sm font-medium text-forest">Presentacion (ej: 500 g)
            <input className={campo} value={v.label} onChange={setV(n, "label")} />
          </label>
          <div className="grid grid-cols-3 gap-2">
            <label className="block text-xs font-medium text-forest">Precio (Bs)
              <input className={campo} value={v.price} onChange={setV(n, "price")} inputMode="decimal" />
            </label>
            <label className="block text-xs font-medium text-forest">Costo (Bs)
              <input className={campo} value={v.cost} onChange={setV(n, "cost")} inputMode="decimal" />
            </label>
            <label className="block text-xs font-medium text-forest">Stock minimo
              <input className={campo} value={v.minStock} onChange={setV(n, "minStock")} inputMode="numeric" />
            </label>
          </div>
          {vs.length > 1 && (
            <button type="button" onClick={() => setVs(vs.filter((_, i) => i !== n))} className="text-xs text-red-700">Quitar presentacion</button>
          )}
        </div>
      ))}
      <button type="button" onClick={() => setVs([...vs, vacia()])} className="rounded-lg border border-beige-dark px-3 py-2 text-sm text-coffee">+ Otra presentacion</button>
      <p className="text-xs text-coffee/70">Se crea como borrador: no aparece en la tienda hasta que lo publiques y subas la foto.</p>
      <button type="button" onClick={crear} disabled={pend} className="w-full rounded-lg bg-forest px-3 py-2 text-sm text-cream disabled:opacity-50">
        {pend ? "Creando..." : "Crear producto"}
      </button>
    </div>
  );
}
