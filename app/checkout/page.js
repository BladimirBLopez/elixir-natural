import CheckoutForm from "../../components/CheckoutForm";

export const metadata = { title: "Finalizar pedido | Elixir Natural" };

export default function Checkout() {
  return (
    <section className="mx-auto max-w-xl px-4 py-10">
      <h1 className="titulo-pagina text-forest">Finalizar pedido</h1>
      <p className="mt-2 text-coffee/80">Completa tus datos. Después podrás pagar y ver cómo va tu pedido.</p>
      <CheckoutForm />
    </section>
  );
}
