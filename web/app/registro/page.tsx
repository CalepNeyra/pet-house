import { AuthForm } from "@/components/auth-form";
import { PublicHeader } from "@/components/brand";
export const metadata = { title: "Crear cuenta" };
export default function Page() {
  return <><PublicHeader /><main className="auth-page" id="contenido"><AuthForm signup /></main></>;
}
