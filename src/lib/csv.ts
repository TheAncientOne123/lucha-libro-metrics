import { stringify } from "csv-stringify/sync";

export function toCsv(records: Record<string, unknown>[]) {
  return stringify(records, { header: true, bom: true, quoted_match: /[\n\r,\"]/ });
}

export function csvResponse(filename: string, records: Record<string, unknown>[]) {
  return new Response(toCsv(records), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
