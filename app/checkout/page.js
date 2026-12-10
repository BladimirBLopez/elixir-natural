import CheckoutForm from "../../components/CheckoutForm";
import { getAjustes } from "../../lib/settings";

export const metadata = { title: "Finalizar pedido | Elixir Natural" };

export default async function Checkout() {
  let qr = "";
  try {
    const a = await getAjustes();
    qr = a.qr_pago_url || "";
  } catch (e) {}
  return (
    <section className="mx-auto max-w-xl px-4 py-10">
      <p className="text-xs font-semibold uppercase tracking-widest text-honey-dark">Último paso</p>
      <h1 className="titulo-pagina mt-1 text-forest">Finalizar pedido</h1>
      <p className="mt-2 text-coffee/80">Completa tus datos y te confirmamos por WhatsApp.</p>
      <CheckoutForm qr={qr} />
    </section>
  );
}
