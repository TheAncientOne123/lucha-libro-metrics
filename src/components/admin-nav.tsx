import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { db } from "@/lib/db";

const links = [
  ["Dashboard", "/admin/dashboard"],
  ["Historias", "/admin/stories"],
  ["Nueva historia", "/admin/stories/new"],
  ["Peticiones", "/admin/requests"],
  ["Usuarios", "/admin/users"],
  ["Comentarios", "/admin/feedback"],
  ["Analytics", "/admin/analytics"],
  ["Exportar datos", "/admin/export"],
  ["Configuración", "/admin/settings"],
] as const;

export async function AdminNav() {
  const pendingRequests = await db.storyRequest.count({ where: { status: "PENDING" } });
  return (
    <aside className="border-b border-stone-200 bg-ink text-stone-100 md:fixed md:inset-y-0 md:w-64 md:border-b-0">
      <div className="p-6"><p className="text-xs uppercase tracking-[0.25em] text-stone-400">Lucha Libro</p><p className="mt-1 text-xl font-bold">Metrics</p></div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:block md:space-y-1">
        {links.map(([label, href]) => <Link key={href} href={href} className="flex items-center justify-between gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm hover:bg-white/10"><span>{label}</span>{href === "/admin/requests" && pendingRequests > 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">{pendingRequests}</span>}</Link>)}
      </nav>
      <form action={logoutAction} className="px-3 pb-5 md:absolute md:inset-x-0 md:bottom-0"><button className="w-full rounded-lg px-3 py-2 text-left text-sm text-stone-300 hover:bg-white/10">Cerrar sesión</button></form>
    </aside>
  );
}
