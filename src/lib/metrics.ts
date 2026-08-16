export type RatingRow = {
  overallRating: number;
  clarityRating: number;
  interestRating: number;
  wordIntegrationRating: number;
  emotionClarityRating: number;
};

export function average(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

export function histogram(values: number[]) {
  const result: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const value of values) if (value >= 1 && value <= 5) result[value] += 1;
  return result;
}

export function percentage(part: number, total: number) {
  return total === 0 ? 0 : (part / total) * 100;
}

export function ratingMetrics(rows: RatingRow[]) {
  return {
    feedbackCount: rows.length,
    overall: average(rows.map((row) => row.overallRating)),
    clarity: average(rows.map((row) => row.clarityRating)),
    interest: average(rows.map((row) => row.interestRating)),
    integration: average(rows.map((row) => row.wordIntegrationRating)),
    emotion: average(rows.map((row) => row.emotionClarityRating)),
  };
}

export function pendingReaders<T extends { id: string }>(readers: T[], evaluatedUserIds: Iterable<string>) {
  const evaluated = new Set(evaluatedUserIds);
  return readers.filter((reader) => !evaluated.has(reader.id));
}
