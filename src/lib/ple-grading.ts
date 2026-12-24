export function isPrimaryClass(classLevel: string | null | undefined): boolean {
  return /^P[1-7]$/i.test((classLevel || "").trim());
}

export function getGradingClassGroup(classLevel: string | null | undefined): "PRIMARY" | "EARLY_YEARS" {
  return isPrimaryClass(classLevel) ? "PRIMARY" : "EARLY_YEARS";
}
