import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function HomePage() {
  const user = await getCurrentUser();
  redirect(!user ? "/login" : user.role === "ADMIN" ? "/admin/dashboard" : "/stories");
}
