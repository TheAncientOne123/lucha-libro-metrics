import { StoryStatus } from "@prisma/client";
import { STATUS_LABELS } from "@/lib/constants";

export function StatusBadge({ status }: { status: StoryStatus }) {
  const color = status === "PUBLISHED" ? "bg-emerald-100 text-emerald-800" : status === "ARCHIVED" ? "bg-stone-200 text-stone-700" : "bg-amber-100 text-amber-800";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>{STATUS_LABELS[status]}</span>;
}
