import { UserRole } from "@prisma/client";
import { StoryForm } from "@/components/story-form";
import { db } from "@/lib/db";

export default async function NewStoryPage() {
  const readers = await db.user.findMany({ where: { role: UserRole.READER }, select: { id: true, name: true, username: true, isActive: true }, orderBy: [{ isActive: "desc" }, { name: "asc" }] });
  return <div className="space-y-6"><div><h1 className="page-title">Nueva historia</h1><p className="muted mt-2">El código estable se asignará automáticamente.</p></div><StoryForm readers={readers} /></div>;
}
