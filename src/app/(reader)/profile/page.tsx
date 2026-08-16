import { PasswordForm } from "@/components/password-form";
import { requireReader } from "@/lib/auth";

export default async function ProfilePage() { const reader = await requireReader(); return <div className="mx-auto max-w-4xl space-y-7 px-5 py-10"><div><h1 className="font-serif text-4xl font-bold">Mi perfil</h1><p className="mt-2 text-stone-500">{reader.name} · @{reader.username}</p></div><PasswordForm /></div>; }
