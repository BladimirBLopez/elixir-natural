import LoginForm from "../../../components/admin/LoginForm.js";
import { Demo } from "../../../components/admin/pedido-ui.js";

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-sm space-y-4 py-8">
      <h1 className="font-serif text-2xl text-forest">Ingreso al admin<Demo /></h1>
      <LoginForm />
    </div>
  );
}
