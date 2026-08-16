import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { getCurrentUser } from "@/lib/auth";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ passwordChanged?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin/dashboard" : "/stories");
  const query = await searchParams;
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <section className="w-full max-w-md">
        <div className="mb-8 text-center"><p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">Taller privado</p><h1 className="mt-3 font-serif text-4xl font-bold">Lucha Libro</h1><p className="mt-3 text-stone-500">Historias breves, lecturas atentas y datos útiles.</p></div>
        <div className="card p-7">{query.passwordChanged && <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Contraseña actualizada. Inicia sesión nuevamente.</p>}<LoginForm /></div>
      </section>
    </main>
  );
}
