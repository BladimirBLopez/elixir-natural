"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { registrarCompraAccion } from "../../app/admin/compras/actions";
import { Boton } from "./ui";

const campo =
  "mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-forest/40";

export default function CompraForm({ variantes, proveedores }) {
  const nuevoItem = () => ({ variantId: variantes[0] ? String(variantes[0].id) : "", codigo: "", cantidad: "", costo: "", vence: "", elabora: "" });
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
          elabora: i.elabora,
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
      <Boton variante={abierto ? "secundario" : "principal"} onClick={() => setAbierto(!abierto)}>
        {abierto ? "Cerrar" : "+ Nueva compra"}
      </Boton>
      {abierto && (
        <div className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
          <label className="block text-sm font-medium text-forest">Proveedor
            <select className={campo} value={prov} onChange={(e) => setProv(e.target.value)}>
              <option value="">Sin proveedor</option>
              {proveedores.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
            </select>
          </label>
          <label className="block text-sm font-medium text-forest">O escribe uno nuevo
            <input className={campo} value={provNuevo} onChange={(e) => setProvNuevo(e.target.value)} placeholder="Nombre" />
          </label>
          {provNuevo && (
            <label className="block text-sm font-medium text-forest">Telefono del proveedor (opcional)
              <input className={campo} value={telNuevo} onChange={(e) => setTelNuevo(e.target.value)} inputMode="tel" />
            </label>
          )}
          {items.map((it, n) => (
            <div key={n} className="space-y-3 rounded-xl border border-beige-dark bg-cream p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-coffee">Producto {n + 1}</p>
              <label className="block text-sm font-medium text-forest">Formato
                <select className={campo} value={it.variantId} onChange={setItem(n, "variantId")}>
                  {variantes.map((v) => (<option key={v.id} value={v.id}>{v.producto} ({v.label})</option>))}
                </select>
              </label>
              <label className="block text-sm font-medium text-forest">Codigo de lote (opcional)
                <input className={campo} value={it.codigo} onChange={setItem(n, "codigo")} placeholder="Vacío = se pone solo" />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-sm font-medium text-forest">Cantidad
                  <input className={campo} value={it.cantidad} onChange={setItem(n, "cantidad")} inputMode="numeric" />
                </label>
                <label className="block text-sm font-medium text-forest">Lo que te cuesta cada uno (Bs)
                  <input className={campo} value={it.costo} onChange={setItem(n, "costo")} inputMode="decimal" />
                </label>
              </div>
              <label className="block text-sm font-medium text-forest">Se preparo el (opcional, vacio = hoy)
                <input type="date" className={campo} value={it.elabora} onChange={setItem(n, "elabora")} />
              </label>
              <label className="block text-sm font-medium text-forest">Vencimiento (opcional)
                <input type="date" className={campo} value={it.vence} onChange={setItem(n, "vence")} />
              </label>
              {items.length > 1 && (
                <Boton variante="peligroSuave" className="w-full" onClick={() => setItems(items.filter((_, i) => i !== n))}>
                  Quitar este producto
                </Boton>
              )}
            </div>
          ))}
          <Boton variante="secundario" className="w-full" onClick={() => setItems([...items, nuevoItem()])}>
            + Otro producto
          </Boton>
          <label className="block text-sm font-medium text-forest">Notas (opcional)
            <input className={campo} value={notas} onChange={(e) => setNotas(e.target.value)} />
          </label>
          <div className="flex items-center justify-between rounded-xl bg-beige px-4 py-3">
            <span className="text-sm font-medium text-coffee">Total de la compra</span>
            <span className="text-lg font-bold text-forest">Bs {total.toFixed(2)}</span>
          </div>
          <Boton className="w-full" onClick={guardar} disabled={pend}>
            {pend ? "Guardando..." : "Guardar compra"}
          </Boton>
        </div>
      )}
    </div>
  );
}
