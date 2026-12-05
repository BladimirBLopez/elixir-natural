import CheckoutForm from "../../components/CheckoutForm";

export const metadata = { title: "Finalizar pedido | Elixir Natural" };

export default function Checkout() {
  return (
    <section className="mx-auto max-w-xl px-4 py-10">
      <p className="text-xs font-semibold uppercase tracking-widest text-honey-dark">Último paso</p>
      <h1 className="mt-1 font-serif text-3xl font-bold text-forest md:text-4xl">Finalizar pedido</h1>
      <p className="mt-2 text-coffee/80">Completa tus datos y te confirmamos por WhatsApp.</p>
      <CheckoutForm />
    </section>
  );
}
