import { PasswordForm } from "@/components/password-form";
import { ProfileColorForm } from "@/components/profile-color-form";
import { requireReader } from "@/lib/auth";

export default async function ProfilePage() {
  const reader = await requireReader();
  return (
    <div className="mx-auto max-w-4xl space-y-7 px-5 py-10">
      <div>
        <h1 className="font-serif text-4xl font-bold">Mi perfil</h1>
        <p className="mt-2 text-stone-500">{reader.name} · @{reader.username}</p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ProfileColorForm initialColor={reader.profileColor} username={reader.username} />
        <PasswordForm />
      </div>
    </div>
  );
}
