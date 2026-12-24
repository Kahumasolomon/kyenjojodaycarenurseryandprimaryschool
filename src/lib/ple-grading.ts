export function isPrimaryClass(classLevel: string | null | undefined): boolean {
  return /^P[1-7]$/i.test((classLevel || "").trim());
}

// Uganda PLE-style subject grading, applied to marks out of 100.
export function getPleGrade(score: number): string {
  if (score >= 90) return "D1";
  if (score >= 80) return "D2";
  if (score >= 70) return "C3";
  if (score >= 60) return "C4";
  if (score >= 55) return "C5";
  if (score >= 50) return "C6";
  if (score >= 45) return "P7";
  if (score >= 40) return "P8";
  return "F9";
}
