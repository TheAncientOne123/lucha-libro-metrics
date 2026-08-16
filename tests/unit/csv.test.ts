import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";

describe("CSV", () => { it("escapa comas, comillas y saltos de línea", () => { const value = toCsv([{ story_code: "HIS-0001", content: "Hola, \"mundo\"\nfin" }]); expect(value).toContain('"Hola, ""mundo""\nfin"'); }); });
