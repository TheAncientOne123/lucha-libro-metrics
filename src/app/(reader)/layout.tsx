import { ReaderNav } from "@/components/reader-nav";
import { requireReader } from "@/lib/auth";

export default async function ReaderLayout({ children }: { children: React.ReactNode }) {
  const reader = await requireReader();
  return <div className="min-h-screen"><ReaderNav name={reader.name} /><main>{children}</main></div>;
}
