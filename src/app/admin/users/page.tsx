import { UserRole } from "@prisma/client";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export default async function UsersPage() {
  const users = await db.user.findMany({ where: { role: UserRole.READER }, include: { _count: { select: { comments: true, feedback: true, storyRequests: true } } }, orderBy: { name: "asc" } });
  return (
    <div className="space-y-6">
      <div className="flex justify-between gap-4"><div><h1 className="page-title">Usuarios</h1><p className="muted mt-2">Lectores invitados y su participación.</p></div><Link className="button-primary self-start" href="/admin/users/new">Nuevo lector</Link></div>
      <div className="card overflow-x-auto"><table className="w-full min-w-[860px]"><thead><tr><th className="table-cell">Nombre</th><th className="table-cell">Username</th><th className="table-cell">Estado</th><th className="table-cell">Peticiones</th><th className="table-cell">Comentarios</th><th className="table-cell">Evaluaciones históricas</th><th className="table-cell">Creado</th></tr></thead><tbody>{users.map((user) => <tr key={user.id}><td className="table-cell"><Link className="font-semibold hover:text-accent" href={`/admin/users/${user.id}`}>{user.name}</Link></td><td className="table-cell">@{user.username}</td><td className="table-cell"><span className={`rounded-full px-2 py-1 text-xs ${user.isActive ? "bg-emerald-100 text-emerald-800" : "bg-stone-200"}`}>{user.isActive ? "Activo" : "Inactivo"}</span></td><td className="table-cell">{user._count.storyRequests}</td><td className="table-cell">{user._count.comments}</td><td className="table-cell">{user._count.feedback}</td><td className="table-cell">{formatDate(user.createdAt)}</td></tr>)}</tbody></table></div>
    </div>
  );
}
