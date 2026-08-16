import { AdminNav } from "@/components/admin-nav";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <div className="min-h-screen"><AdminNav /><main className="p-5 md:ml-64 md:p-9">{children}</main></div>;
}
