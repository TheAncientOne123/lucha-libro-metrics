import { describe, expect, it } from "vitest";
import { average, histogram, pendingReaders, percentage, ratingMetrics } from "@/lib/metrics";

describe("métricas", () => {
  it("calcula promedios sin redondear la fuente", () => { expect(average([4, 5, 4])).toBeCloseTo(4.333333); expect(average([])).toBeNull(); });
  it("crea histogramas 1–5", () => { expect(histogram([1, 2, 2, 5])).toEqual({ 1: 1, 2: 2, 3: 0, 4: 0, 5: 1 }); });
  it("evita división entre cero", () => { expect(percentage(4, 0)).toBe(0); expect(percentage(3, 4)).toBe(75); });
  it("agrega las cinco dimensiones", () => { const result = ratingMetrics([{ overallRating: 5, clarityRating: 4, interestRating: 3, wordIntegrationRating: 2, emotionClarityRating: 1 }, { overallRating: 3, clarityRating: 4, interestRating: 5, wordIntegrationRating: 4, emotionClarityRating: 3 }]); expect(result).toEqual({ feedbackCount: 2, overall: 4, clarity: 4, interest: 4, integration: 3, emotion: 2 }); });
  it("calcula lectores pendientes", () => { expect(pendingReaders([{ id: "a" }, { id: "b" }], ["a"])).toEqual([{ id: "b" }]); });
});
