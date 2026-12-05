"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { registrarCompraAccion } from "../../app/admin/compras/actions";

const campo = "mt-1 w-full rounded-lg border border-beige-dark bg-white px-3 py-2 text-sm";

export default function CompraForm({ variantes, proveedores }) {
  const nuevoItem = () => ({ variantId: variantes[0] ? String(variantes[0].id) : "", codigo: "", cantidad: "", costo: "", vence: "" });
  const [abierto, setAbierto] = useState(false);
  const [pend, start] = useTransition();
  const [prov, setProv] = useState("");
  const [provNuevo, setProvNuevo] = useState("");
  const [telNuevo, setTelNuevo] = useState("");
  const [notas, setNotas] = useState("");
  const [items, setItems] = useState([nuevoItem()]);

  const setItem = (n, k) => (e) => setItems(items.map((it, i) => (i === n ? { ...it, [k]: e.target.value } : it)));
  const total = items.reduce((s, i) => s + (Number(i.cantidad) || 0) * (Number(i.costo) || 0), 0);

  function guardar() {
    start(async () => {
      const r = await registrarCompraAccion({
        proveedorId: prov ? Number(prov) : null,
        proveedorNuevo: provNuevo,
        telefonoNuevo: telNuevo,
        notas,
        items: items.map((i) => ({
          variantId: Number(i.variantId),
          codigo: i.codigo,
          cantidad: Number(i.cantidad),
          costo: Number(i.costo),
          vence: i.vence,
        })),
      });
      if (r && r.error) toast.error(r.error);
      else {
        toast.success("Compra registrada");
        setAbierto(false);
        setProv("");
        setProvNuevo("");
        setTelNuevo("");
        setNotas("");
        setItems([nuevoItem()]);
      }
    });
  }

  return (
    <div className="space-y-3">
      <button onClick={() => setAbierto(!abierto)} className="rounded-lg bg-forest px-3 py-2 text-sm text-cream">
        {abierto ? "Cerrar" : "+ Nueva compra"}
      </button>
      {abierto && (
        <div className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
          <label className="block text-sm font-medium text-forest">Proveedor (opcional)
            <select className={campo} value={prov} onChange={(e) => setProv(e.target.value)}>
              <option value="">Sin proveedor</option>
              {proveedores.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
            </select>
          </label>
          <label className="block text-sm font-medium text-forest">O proveedor nuevo (opcional)
            <input className={campo} value={provNuevo} onChange={(e) => setProvNuevo(e.target.value)} placeholder="Nombre" />
          </label>
          {provNuevo && (
            <label className="block text-sm font-medium text-forest">Telefono del proveedor (opcional)
              <input className={campo} value={telNuevo} onChange={(e) => setTelNuevo(e.target.value)} inputMode="tel" />
            </label>
          )}
          {items.map((it, n) => (
            <div key={n} className="space-y-2 rounded-xl border border-beige-dark p-3">
              <p className="text-xs font-semibold text-coffee">Producto {n + 1}</p>
              <label className="block text-sm font-medium text-forest">Presentacion
                <select className={campo} value={it.variantId} onChange={setItem(n, "variantId")}>
                  {variantes.map((v) => (<option key={v.id} value={v.id}>{v.producto} ({v.label})</option>))}
                </select>
              </label>
              <label className="block text-sm font-medium text-forest">Codigo de lote
                <input className={campo} value={it.codigo} onChange={setItem(n, "codigo")} placeholder="Ej: MIEL-1205" />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-sm font-medium text-forest">Cantidad
                  <input className={campo} value={it.cantidad} onChange={setItem(n, "cantidad")} inputMode="numeric" />
                </label>
                <label className="block text-sm font-medium text-forest">Costo unidad (Bs)
                  <input className={campo} value={it.costo} onChange={setItem(n, "costo")} inputMode="decimal" />
                </label>
              </div>
              <label className="block text-sm font-medium text-forest">Vencimiento (opcional)
                <input type="date" className={campo} value={it.vence} onChange={setItem(n, "vence")} />
              </label>
              {items.length > 1 && (
                <button onClick={() => setItems(items.filter((_, i) => i !== n))} className="text-xs text-red-700">Quitar este producto</button>
              )}
            </div>
          ))}
          <button onClick={() => setItems([...items, nuevoItem()])} className="rounded-lg border border-beige-dark px-3 py-1 text-xs text-coffee">+ Otro producto</button>
          <label className="block text-sm font-medium text-forest">Notas (opcional)
            <input className={campo} value={notas} onChange={(e) => setNotas(e.target.value)} />
          </label>
          <p className="text-sm font-semibold text-forest">Total: Bs {total.toFixed(2)}</p>
          <button onClick={guardar} disabled={pend} className="w-full rounded-lg bg-forest px-3 py-2 text-sm text-cream disabled:opacity-50">
            {pend ? "Guardando..." : "Guardar compra"}
          </button>
        </div>
      )}
    </div>
  );
}
