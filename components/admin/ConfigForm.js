"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { firmarMarcaAccion, guardarAjustesAccion, guardarImagenAjusteAccion, guardarCalendarioAccion, alternarSemanaAccion } from "../../app/admin/configuracion/actions";
import { Boton, claseBoton } from "./ui";
import { dia } from "../../lib/pedido-flujo.mjs";
import { HERO_TITULO, HERO_TEXTO, HERO_BOTON } from "../../lib/textos-inicio";

const caja = "max-w-2xl space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm";
const campo =
  "mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base md:text-sm text-coffee focus:outline-none focus:ring-2 focus:ring-forest/40";

function ImagenAjuste({ clave, titulo, ayuda, url }) {
  const [actual, setActual] = useState(url);
  const [pend, start] = useTransition();

  function subir(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Elige una imagen");
    if (file.size > 10 * 1024 * 1024) return toast.error("La imagen pesa mas de 10 MB");
    start(async () => {
      try {
        const firma = await firmarMarcaAccion();
        if (firma.error) return toast.error(firma.error);
        const fd = new FormData();
        fd.append("file", file);
        fd.append("api_key", firma.apiKey);
        fd.append("timestamp", String(firma.timestamp));
        fd.append("signature", firma.signature);
        fd.append("folder", firma.folder);
        const res = await fetch("https://api.cloudinary.com/v1_1/" + firma.cloudName + "/image/upload", { method: "POST", body: fd });
        const j = await res.json();
        if (!res.ok || !j.secure_url) return toast.error("CFG-503: Cloudinary rechazo la subida");
        const r = await guardarImagenAjusteAccion({ clave, url: j.secure_url });
        if (r && r.error) return toast.error(r.error);
        setActual(r.url || "");
        toast.success("Imagen guardada");
      } catch (err) {
        toast.error("CFG-504: no se pudo subir la imagen");
      }
    });
  }

  function quitar() {
    start(async () => {
      const r = await guardarImagenAjusteAccion({ clave, url: "" });
      if (r && r.error) toast.error(r.error);
      else {
        setActual("");
        toast.success("Imagen quitada");
      }
    });
  }

  return (
    <div className={caja}>
      <p className="text-sm font-semibold text-forest">{titulo}</p>
      <p className="text-sm text-coffee/70">{ayuda}</p>
      {actual ? (
        <img src={actual} alt={titulo} className="h-40 max-w-full rounded-xl border border-beige-dark bg-beige object-contain" />
      ) : (
        <p className="text-sm text-coffee/70">Sin imagen todavia.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <label className={claseBoton("principal", "cursor-pointer" + (pend ? " pointer-events-none opacity-50" : ""))}>
          {pend ? "Subiendo..." : actual ? "Cambiar imagen" : "Subir imagen"}
          <input type="file" accept="image/*" onChange={subir} disabled={pend} className="hidden" />
        </label>
        {actual && (
          <Boton variante="peligroSuave" onClick={quitar} disabled={pend}>
            Quitar imagen
          </Boton>
        )}
      </div>
    </div>
  );
}

const DIAS_PRODUCCION = [
  "Lunes",
  "Martes",
  "Miercoles",
  "Jueves",
  "Viernes",
  "Sabado",
  "Domingo"
];

function SemanasSinPan({ semanas }) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  async function cambiar(s) {
    const cerrar = !s.cerrada;
    if (cerrar && s.pedidos > 0 && !window.confirm("Ya hay " + s.pedidos + " pedido(s) para ese sábado. Esos no cambian solos: escríbeles. ¿Cerrar igual?")) return;
    setOcupado(true);
    try {
      const r = await alternarSemanaAccion({ fecha: s.fecha, cerrar });
      if (r?.error) toast.error(r.error); else toast.success(cerrar ? "Semana cerrada" : "Semana abierta");
      router.refresh();
    } catch { toast.error("Error de conexion."); }
    setOcupado(false);
  }
  return (
    <div className={caja}>
      <div>
        <p className="text-lg font-semibold text-forest">Semanas sin pan</p>
        <p className="text-sm text-coffee/70">Cierra un sábado y la tienda ofrecerá el siguiente.</p>
      </div>
      <ul className="divide-y divide-beige-dark">
        {semanas.map((s) => (
          <li key={s.fecha} className="flex items-center justify-between gap-3 py-2">
            <span className="text-sm">
              <span className="block font-semibold text-forest">{dia(s.fecha)}</span>
              <span className={s.cerrada ? "text-red-700" : "text-coffee/70"}>{s.cerrada ? "Sin pan" : s.pedidos > 0 ? s.pedidos + " pedido(s)" : "Abierta"}</span>
            </span>
            <Boton variante={s.cerrada ? "secundario" : "peligroSuave"} disabled={ocupado} onClick={() => cambiar(s)}>{s.cerrada ? "Abrir" : "Cerrar"}</Boton>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CalendarioConfig({ calendario }) {
  const router = useRouter();

  const [f, setF] = useState({
    weekday: String(calendario.production_weekday),
    cutoffDays: calendario.cutoff_days_before == null
      ? ""
      : String(calendario.cutoff_days_before),
    cutoffTime: calendario.cutoff_time || "",
    active: calendario.active === true
  });

  const [ocupado, setOcupado] = useState(false);

  const set = (k, v) =>
    setF((anterior) => ({
      ...anterior,
      [k]: v
    }));

  const configurado =
    f.cutoffDays !== "" && f.cutoffTime !== "";

  const diaCierre =
    DIAS_PRODUCCION[
      (Number(f.weekday) - 1 -
       Number(f.cutoffDays || 0) + 7) % 7
    ];

  async function guardar(e) {
    e.preventDefault();

    if (ocupado) return;

    if (f.active && !configurado) {
      toast.error("Configura primero el horario de cierre.");
      return;
    }

    setOcupado(true);

    try {
      const r = await guardarCalendarioAccion({
        id: Number(calendario.id),
        weekday: Number(f.weekday),
        cutoffDays: f.cutoffDays === ""
          ? null
          : Number(f.cutoffDays),
        cutoffTime: f.cutoffTime || null,
        active: f.active
      });

      if (!r?.ok) {
        toast.error(
          r?.error || "No se pudo guardar."
        );
        return;
      }

      toast.success("Calendario actualizado");
      router.refresh();

    } catch {
      toast.error("Error de conexion.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={guardar} className={caja}>
      <div>
        <p className="text-lg font-semibold text-forest">
          {calendario.name}
        </p>

        <p className="text-xs text-coffee/70">
          {calendario.productos} productos asociados
        </p>
      </div>

      <label className="block text-sm text-coffee">
        Dia de elaboracion

        <select
          className={campo}
          value={f.weekday}
          disabled={ocupado}
          onChange={(e) => set("weekday", e.target.value)}
        >
          {DIAS_PRODUCCION.map((dia, i) => (
            <option key={dia} value={i + 1}>
              {dia}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm text-coffee">
        Anticipacion del cierre

        <select
          className={campo}
          value={f.cutoffDays}
          disabled={ocupado}
          onChange={(e) => set("cutoffDays", e.target.value)}
        >
          <option value="">Sin configurar</option>

          {Array.from({ length: 7 }, (_, i) => (
            <option key={i} value={i}>
              {i === 0
                ? "El mismo dia"
                : i === 1
                  ? "1 dia antes"
                  : i + " dias antes"}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm text-coffee">
        Hora limite de pedidos

        <input
          type="time"
          className={campo}
          value={f.cutoffTime}
          disabled={ocupado}
          onChange={(e) => set("cutoffTime", e.target.value)}
        />
      </label>

      {configurado && (
        <div className="rounded-xl bg-beige p-3 text-sm text-coffee">
          <p className="font-semibold text-forest">
            Horario de produccion
          </p>

          <p>
            Elaboracion: {DIAS_PRODUCCION[Number(f.weekday) - 1]}
          </p>

          <p>
            Cierre: {diaCierre} a las {f.cutoffTime}
          </p>

          <p className="mt-1 text-xs text-coffee/70">
            Horario de Bolivia
          </p>
        </div>
      )}

      <label className="flex items-center gap-3 rounded-xl border border-beige-dark p-3">
        <input
          type="checkbox"
          checked={f.active}
          disabled={ocupado}
          className="h-5 w-5 accent-forest"
          onChange={(e) => set("active", e.target.checked)}
        />

        <span className="flex-1">
          <span className="block text-sm font-semibold text-forest">
            Calendario activo
          </span>

          <span className="block text-xs text-coffee/70">
            Permitir pedidos programados.
          </span>
        </span>
      </label>

      <div className="space-y-1 rounded-xl bg-beige p-3 text-sm">
        <p className="font-semibold text-forest">
          Configuracion guardada
        </p>

        <p>
          Estado: {calendario.active
            ? "Activo"
            : "Desactivado"}
        </p>

        {calendario.proxima_fecha ? (
          <>
            <p>
              Proximo ciclo calculado: {calendario.proxima_fecha}
            </p>
            <p>
              Cierre calculado: {calendario.proximo_cierre}
            </p>
          </>
        ) : (
          <p>Horario de cierre pendiente de configurar.</p>
        )}
      </div>

      <Boton
        type="submit"
        className="w-full sm:w-auto"
        disabled={ocupado}
      >
        {ocupado
          ? "Guardando..."
          : "Guardar calendario"}
      </Boton>
    </form>
  );
}

export default function ConfigForm({
  inicial,
  calendarios = [],
  semanas = []
}) {
  const [f, setF] = useState({
    instagram: inicial.instagram,
    facebook: inicial.facebook,
    tiktok: inicial.tiktok,
    qr_titular: inicial.qr_titular || "",
    horario: inicial.horario,
    ciudad: inicial.ciudad,
    zona_entrega: inicial.zona_entrega,
    hero_titulo: inicial.hero_titulo || HERO_TITULO,
    hero_texto: inicial.hero_texto || HERO_TEXTO,
    hero_boton: inicial.hero_boton || HERO_BOTON,
  });
  const [pend, start] = useTransition();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function guardar(e) {
    e.preventDefault();
    start(async () => {
      const r = await guardarAjustesAccion(f);
      if (r && r.error) toast.error(r.error);
      else toast.success("Configuracion guardada");
    });
  }

  return (
    <div className="space-y-4">
      {semanas.length > 0 && <SemanasSinPan semanas={semanas} />}

      {calendarios.map((c) => (
        <CalendarioConfig
          key={[
            c.id,
            c.production_weekday,
            c.cutoff_days_before,
            c.cutoff_time,
            c.active
          ].join("-")}
          calendario={c}
        />
      ))}

      <ImagenAjuste clave="logo_url" titulo="Logo" ayuda="Mejor con fondo transparente o claro." url={inicial.logo_url} />
      <ImagenAjuste clave="portada_url" titulo="Imagen de portada" ayuda="Foto grande para la portada de la tienda. Mejor horizontal." url={inicial.portada_url} />
      <ImagenAjuste clave="qr_pago_url" titulo="QR de pago" ayuda="Se muestra al cliente despues de hacer el pedido. Sube el QR nitido, sin recortar." url={inicial.qr_pago_url || ""} />
      <form onSubmit={guardar} className={caja}>
        <p className="text-sm font-semibold text-forest">Textos del inicio</p>
        <label className="block text-sm text-coffee">Titulo
          <input className={campo} value={f.hero_titulo} onChange={set("hero_titulo")} maxLength={80} />
        </label>
        <label className="block text-sm text-coffee">Subtitulo
          <textarea className={campo + " py-2"} rows={2} value={f.hero_texto} onChange={set("hero_texto")} maxLength={200} />
        </label>
        <label className="block text-sm text-coffee">Texto del boton principal
          <input className={campo} value={f.hero_boton} onChange={set("hero_boton")} maxLength={30} />
        </label>
        <p className="pt-2 text-sm font-semibold text-forest">Datos de la tienda</p>
        <label className="block text-sm text-coffee">Titular del QR de pago
          <input className={campo} value={f.qr_titular} onChange={set("qr_titular")} maxLength={80} placeholder="Nombre que ve el cliente en su banco" />
        </label>
        <label className="block text-sm text-coffee">Ciudad
          <input className={campo} value={f.ciudad} onChange={set("ciudad")} />
        </label>
        <label className="block text-sm text-coffee">Zona de entrega
          <input className={campo} value={f.zona_entrega} onChange={set("zona_entrega")} />
        </label>
        <label className="block text-sm text-coffee">Horario de atencion
          <textarea className={campo + " py-2"} rows={2} value={f.horario} onChange={set("horario")} />
        </label>
        <label className="block text-sm text-coffee">Instagram (enlace completo)
          <input className={campo} value={f.instagram} onChange={set("instagram")} inputMode="url" placeholder="https://" />
        </label>
        <label className="block text-sm text-coffee">Facebook (enlace completo)
          <input className={campo} value={f.facebook} onChange={set("facebook")} inputMode="url" placeholder="https://" />
        </label>
        <label className="block text-sm text-coffee">TikTok (enlace completo)
          <input className={campo} value={f.tiktok} onChange={set("tiktok")} inputMode="url" placeholder="https://" />
        </label>
        <Boton type="submit" className="w-full sm:w-auto" disabled={pend}>
          {pend ? "Guardando..." : "Guardar datos"}
        </Boton>
      </form>
    </div>
  );
}
