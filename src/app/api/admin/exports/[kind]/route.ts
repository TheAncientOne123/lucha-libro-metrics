import { getCurrentUser } from "@/lib/auth";
import { csvResponse } from "@/lib/csv";
import { exportRecords } from "@/lib/export-data";

export async function GET(_request: Request, { params }: { params: Promise<{ kind: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("No autenticado", { status: 401 });
  if (user.role !== "ADMIN") return new Response("Prohibido", { status: 403 });
  const { kind } = await params;
  const records = await exportRecords(kind);
  if (!records) return new Response("Exportación desconocida", { status: 404 });
  return csvResponse(`${kind}.csv`, records);
}
