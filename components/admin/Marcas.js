"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { guardarDatosMarcaAccion, moverProductosAccion } from "../../app/admin/productos/marcas/actions";

const chip = (on) => "min-h-[44px] rounded-full border px-4 text-sm font-semibold " + (on ? "border-forest bg-forest text-white" : "border-beige-dark bg-white text-coffee");
const caja = "min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-coffee";

export default function Marcas({ marcas, productos }) {
  const router = useRouter();
  const [pend, start] = useTransition();
  const [sel, setSel] = useState(marcas[0] ? marcas[0].id : 0);
  const actual = marcas.find((m) => m.id === sel);
  const [form, setForm] = useState({ name: actual?.name || "", origin: actual?.origin || "" });
  const [seccion, setSeccion] = useState("");
  const [texto, setTexto] = useState("");
  const [ids, setIds] = useState([]);
  const [msg, setMsg] = useState("");

  const nombre = (id) => marcas.find((m) => m.id === id)?.name || "Sin marca";
  const elegir = (id) => {
    const m = marcas.find((x) => x.id === id);
    setSel(id); setForm({ name: m?.name || "", origin: m?.origin || "" }); setIds([]); setMsg("");
  };
  const lista = productos.filter((p) => (!seccion || p.seccion === seccion) && p.name.toLowerCase().includes(texto.toLowerCase()));
  const correr = (accion, datos, listo) => start(async () => {
    const r = await accion(datos);
    setMsg(r.error || listo);
    if (r.ok) { setIds([]); router.refresh(); }
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[...marcas, { id: 0, name: "Sin marca" }, { id: -1, name: "+ Nueva" }].map((m) => (
          <button key={m.id} type="button" className={chip(sel === m.id)} onClick={() => elegir(m.id)}>
            {m.name}{m.id >= 0 && " (" + productos.filter((p) => (p.marca || 0) === m.id).length + ")"}
          </button>
        ))}
      </div>
      {sel !== 0 && (
        <div className="space-y-2">
          <input className={caja} placeholder="Nombre de la marca" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className={caja} placeholder="Lugar de elaboración (opcional)" value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} />
          <button type="button" disabled={pend} className={chip(true)} onClick={() => correr(guardarDatosMarcaAccion, { id: sel > 0 ? sel : null, ...form }, "Marca guardada")}>Guardar marca</button>
        </div>
      )}
      {msg && <p role="status" className="text-sm font-semibold text-forest">{msg}</p>}
      {sel >= 0 && (
        <div className="space-y-2">
          <p className="text-sm text-coffee">Marca los productos que van en <b>{nombre(sel)}</b>.</p>
          <select className={caja} value={seccion} onChange={(e) => setSeccion(e.target.value)}>
            <option value="">Todas las secciones</option>
            {[...new Set(productos.map((p) => p.seccion))].map((s) => <option key={s}>{s}</option>)}
          </select>
          <input className={caja} placeholder="Buscar producto" value={texto} onChange={(e) => setTexto(e.target.value)} />
          <ul className="divide-y divide-beige-dark rounded-xl border border-beige-dark bg-white">
            {lista.filter((p) => (p.marca || 0) !== sel).map((p) => (
              <li key={p.id}>
                <label className="flex min-h-[48px] items-center gap-3 px-3 py-2 text-sm text-coffee">
                  <input type="checkbox" className="h-5 w-5" checked={ids.includes(p.id)} onChange={() => setIds(ids.includes(p.id) ? ids.filter((i) => i !== p.id) : [...ids, p.id])} />
                  <span className="flex-1">{p.name}<span className="block text-xs text-coffee/60">{p.seccion} · {nombre(p.marca)}</span></span>
                </label>
              </li>
            ))}
          </ul>
          {ids.length > 0 && (
            <button type="button" disabled={pend} className={"sticky bottom-3 w-full " + chip(true)} onClick={() => correr(moverProductosAccion, { ids, marcaId: sel || null }, "Productos movidos")}>
              Mover {ids.length} a {nombre(sel)}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
