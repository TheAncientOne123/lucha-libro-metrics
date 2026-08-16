import { PasswordForm } from "@/components/password-form";
import { requireAdmin } from "@/lib/auth";

export default async function AdminSettingsPage() { const user = await requireAdmin(); return <div className="space-y-6"><div><h1 className="page-title">Configuración</h1><p className="muted mt-2">Cuenta de {user.name} · @{user.username}</p></div><PasswordForm /></div>; }
