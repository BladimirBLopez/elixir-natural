"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { guardarProductoAccion } from "../../app/admin/productos/actions";

const campo = "mt-1 w-full rounded-lg border border-beige-dark bg-white px-3 py-2 text-sm";
const num = (x) => Number(String(x).replace(",", "."));

export default function ProductoEditar({ producto }) {
  const [pend, start] = useTransition();
  const [f, setF] = useState({
    name: producto.name,
    description: producto.description || "",
    status: producto.status,
    sortOrder: String(producto.sort_order),
    featured: !!producto.featured,
    coldChain: !!producto.requires_cold_chain,
  });
  const [vs, setVs] = useState(
    producto.variantes.map((v) => ({ id: v.id, sku: v.sku, label: v.label, price: String(v.price), cost: String(v.cost), minStock: String(v.min_stock), active: !!v.active }))
  );
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setCk = (k) => (e) => setF({ ...f, [k]: e.target.checked });
  const setV = (n, k) => (e) => setVs(vs.map((v, i) => (i === n ? { ...v, [k]: e.target.value } : v)));
  const setVck = (n) => (e) => setVs(vs.map((v, i) => (i === n ? { ...v, active: e.target.checked } : v)));

  function guardar() {
    start(async () => {
      const r = await guardarProductoAccion({
        id: producto.id,
        name: f.name,
        description: f.description,
        status: f.status,
        sortOrder: num(f.sortOrder),
        featured: f.featured,
        coldChain: f.coldChain,
        variants: vs.map((v) => ({ id: v.id, label: v.label, price: num(v.price), cost: num(v.cost), minStock: num(v.minStock), active: v.active })),
      });
      if (r && r.error) toast.error(r.error);
      else toast.success("Producto guardado");
    });
  }

  return (
    <div className="max-w-2xl space-y-4">
      <label className="block text-sm font-medium text-forest">Nombre
        <input className={campo} value={f.name} onChange={set("name")} />
      </label>
      <label className="block text-sm font-medium text-forest">Descripcion
        <textarea rows={3} className={campo} value={f.description} onChange={set("description")} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium text-forest">Estado
          <select className={campo} value={f.status} onChange={set("status")}>
            <option value="published">Publicado (se ve en la tienda)</option>
            <option value="draft">Borrador (oculto)</option>
            <option value="archived">Archivado (oculto)</option>
          </select>
        </label>
        <label className="block text-sm font-medium text-forest">Orden en tienda
          <input className={campo} value={f.sortOrder} onChange={set("sortOrder")} inputMode="numeric" />
        </label>
      </div>
      <div className="flex flex-wrap gap-4 text-sm text-coffee">
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.featured} onChange={setCk("featured")} /> Destacado</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.coldChain} onChange={setCk("coldChain")} /> Cadena de frio</label>
      </div>
      <p className="text-sm font-semibold text-forest">Presentaciones</p>
      {vs.map((v, n) => (
        <div key={v.id} className="space-y-2 rounded-xl border border-beige-dark bg-white p-3">
          <p className="text-xs text-coffee/70">SKU {v.sku}</p>
          <label className="block text-sm font-medium text-forest">Presentacion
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
          <label className="flex items-center gap-2 text-sm text-coffee"><input type="checkbox" checked={v.active} onChange={setVck(n)} /> Activa (se puede vender)</label>
        </div>
      ))}
      <button onClick={guardar} disabled={pend} className="w-full rounded-lg bg-forest px-3 py-2 text-sm text-cream disabled:opacity-50">
        {pend ? "Guardando..." : "Guardar cambios"}
      </button>
    </div>
  );
}
