import { UserCreateForm } from "@/components/user-create-form";

export default function NewUserPage() { return <div className="space-y-6"><div><h1 className="page-title">Nuevo lector</h1><p className="muted mt-2">Asigna una cuenta privada. La contraseña no podrá recuperarse.</p></div><UserCreateForm /></div>; }
