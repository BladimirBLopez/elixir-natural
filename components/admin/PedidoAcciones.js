"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { cambiarEstadoAccion, marcarEnviadoAccion, cancelarPedidoAccion, registrarProduccionAccion } from "../../app/admin/pedidos/actions";
import { claseBoton } from "./ui";

const SIG = { preparando: "Marcar entregado", enviado: "Marcar entregado" };
const CANCELABLES = ["pendiente", "confirmado", "preparando"];

function RegistroProduccion({ code, item }) {
  const router = useRouter();
  const [cantidad, setCantidad] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const elaborado = item.cantidadProducida;
  const pendiente = item.cantidad - elaborado;
  const adicional = Number(cantidad);

  const valido =
    Number.isInteger(adicional) &&
    adicional > 0 &&
    adicional <= pendiente;

  async function guardar(completar = false) {
    const cantidadReal = completar
      ? pendiente
      : adicional;

    if (
      ocupado ||
      !Number.isInteger(cantidadReal) ||
      cantidadReal <= 0 ||
      cantidadReal > pendiente
    ) return;

    setOcupado(true);

    try {
      const r = await registrarProduccionAccion({
        code,
        itemId: item.itemId,
        esperado: elaborado,
        producido: elaborado + cantidadReal
      });

      if (!r?.ok) {
        toast.error(
          r?.error || "No se pudo registrar la produccion"
        );
        return;
      }

      setCantidad("");
      toast.success("Produccion registrada");
      router.refresh();

    } catch {
      toast.error("Error de conexion. Revisa el pedido.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="mt-3 space-y-2">
      <button
        type="button"
        disabled={ocupado || pendiente <= 0}
        onClick={() => guardar(true)}
        className={claseBoton("principal", "w-full")}
      >
        {ocupado
          ? "Registrando..."
          : "Completar elaboración (" + pendiente + ")"}
      </button>

      <details className="rounded-xl border border-beige-dark p-3">
        <summary className="cursor-pointer text-sm font-semibold text-coffee">
          Registrar elaboración parcial
        </summary>

        <div className="mt-3 space-y-2">
          <label className="block text-xs font-medium text-coffee">
            Cantidad adicional elaborada
            {item.piezasPorPaquete > 1
              ? " (paquetes)"
              : " (presentaciones)"}

            <input
              type="number"
              min={1}
              max={pendiente}
              step={1}
              inputMode="numeric"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              disabled={ocupado}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3"
            />
          </label>

          <button
            type="button"
            disabled={ocupado || !valido}
            onClick={() => guardar(false)}
            className={claseBoton("secundario", "w-full")}
          >
            Registrar cantidad parcial
          </button>
        </div>
      </details>
    </div>
  );
}

export default function PedidoAcciones({
  code, estado, pago, esAdmin, metodo, items = []
}) {
  const [pend, start] = useTransition();
  const [error, setError] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");

  const produccion = items.filter(
    (i) => i.produccionControlable
  );

  const produccionIncompleta = produccion.some(
    (i) => i.cantidadProducida < i.cantidad
  );

  const hayProduccionReal = produccion.some(
    (i) => i.cantidadProducida > 0
  );

  const permiteProduccion =
    esAdmin &&
    pago === "verificado" &&
    ["confirmado", "preparando"].includes(estado);
  const campo = "min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm";

  const enviar = estado === "preparando" && metodo === "entrega";
  function avanzar() {
    setError("");
    start(async () => {
      const r = enviar ? await marcarEnviadoAccion({ code }) : await cambiarEstadoAccion({ code, estado });
      if (r && r.error) { setError(r.error); toast.error(r.error); }
      else toast.success("Estado actualizado");
    });
  }
  function anular() {
    setError("");
    start(async () => {
      const r = await cancelarPedidoAccion({ code, motivo });
      if (r && r.error) { setError(r.error); toast.error(r.error); }
      else { setAbierto(false); toast.success("Pedido anulado. Stock asignado liberado cuando corresponde."); }
    });
  }

  return (
    <div className="w-full space-y-2">
      <div className="flex flex-wrap gap-2">
        {SIG[estado] &&
          !produccionIncompleta &&
          pago === "verificado" && (
          <button onClick={avanzar} disabled={pend || produccionIncompleta || pago !== "verificado"} className={claseBoton("principal", "w-full sm:w-auto")}>
            {enviar ? "Marcar enviado" : SIG[estado]}
          </button>
        )}
        {SIG[estado] && produccionIncompleta && (
          <p className="w-full rounded-xl bg-beige p-3 text-xs font-medium text-honey-dark">
            Completa la elaboracion de todos los productos antes de entregar.
          </p>
        )}

        {SIG[estado] && pago !== "verificado" && (
          <p className="w-full text-xs text-coffee/70">
            Registra el pago antes de marcar entregado.
          </p>
        )}

        {esAdmin && pago === "verificado" && CANCELABLES.includes(estado) && (<p className="w-full text-xs text-coffee/60">Para anular, primero reembolsa el pago.</p>)}
        {esAdmin && pago !== "verificado" && CANCELABLES.includes(estado) && (
          <button onClick={() => setAbierto(!abierto)} disabled={pend} className={claseBoton("peligroSuave", "w-full sm:w-auto")}>
            Anular con motivo
          </button>
        )}
      </div>
      {estado === "cancelado" && hayProduccionReal && (
        <p className="rounded-xl bg-beige p-3 text-sm text-honey-dark">
          Este pedido conserva produccion realizada.
          Revisa el destino de los productos elaborados.
        </p>
      )}

      {abierto && (
        <div className="space-y-2 rounded-xl border border-beige-dark bg-white p-3 shadow-sm">
          {hayProduccionReal && (
            <p className="rounded-xl bg-beige p-3 text-xs text-honey-dark">
              Este pedido tiene productos elaborados.
              La produccion quedara registrada y no
              ingresara automaticamente al inventario.
            </p>
          )}

          <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo de la anulacion" className={campo} />
          <button onClick={anular} disabled={pend} className={claseBoton("peligro", "w-full")}>
            Confirmar anulacion (devuelve el stock)
          </button>
        </div>
      )}
      {produccion.length > 0 && (
        <section className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-forest">
            Control de produccion
          </h2>

          {produccion.map((item) => {
            const elaborado = item.cantidadProducida;
            const pendiente = item.cantidad - elaborado;
            const completo = pendiente === 0;

            return (
              <div
                key={item.itemId}
                className="rounded-xl border border-beige-dark p-3"
              >
                <p className="font-semibold text-forest">
                  {item.producto}
                </p>

                <p className="text-xs text-coffee/70">
                  {item.presentacion}
                </p>

                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  {[
                    ["Solicitado", item.cantidad],
                    ["Elaborado", elaborado],
                    ["Pendiente", pendiente]
                  ].map(([titulo, valor]) => (
                    <div key={titulo} className="rounded-lg bg-beige p-2">
                      <p className="text-xs text-coffee/70">
                        {titulo}
                      </p>
                      <p className="text-lg font-bold text-forest">
                        {valor}
                      </p>
                    </div>
                  ))}
                </div>

                {item.piezasPorPaquete > 1 && (
                  <div className="mt-3 space-y-1 rounded-lg bg-beige p-3 text-xs text-coffee">
                    <p className="font-semibold text-forest">
                      {item.piezasPorPaquete} piezas por paquete
                    </p>
                    <p>
                      Piezas solicitadas: {item.cantidad * item.piezasPorPaquete}
                    </p>
                    <p>
                      Piezas elaboradas: {elaborado * item.piezasPorPaquete}
                    </p>
                    <p>
                      Piezas pendientes: {pendiente * item.piezasPorPaquete}
                    </p>
                  </div>
                )}

                <progress
                  value={elaborado}
                  max={item.cantidad}
                  className="mt-3 h-2 w-full accent-forest"
                  aria-label="Avance de produccion"
                />

                {completo ? (
                  <p className="mt-2 text-sm font-semibold text-green-700">
                    Elaboracion completa
                  </p>
                ) : pago !== "verificado" &&
                  ["pendiente", "confirmado", "preparando"].includes(estado) ? (
                  <p className="mt-2 text-xs font-medium text-honey-dark">
                    Primero registra el pago completo.
                  </p>
                ) : !item.planificado ? (
                  <p className="mt-2 text-xs text-honey-dark">
                    Pendiente de planificacion
                  </p>
                ) : permiteProduccion ? (
                  <RegistroProduccion
                    key={item.itemId + "-" + elaborado}
                    code={code}
                    item={item}
                  />
                ) : null}

                {item.producidoEn && (
                  <p className="mt-2 text-xs text-coffee/60">
                    Finalizado: {item.producidoEn}
                  </p>
                )}
              </div>
            );
          })}
        </section>
      )}

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}
