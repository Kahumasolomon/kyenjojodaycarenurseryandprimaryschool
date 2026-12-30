import { createHmac } from "crypto";

export function admissionIdentityKey(input: {
  firstName: string;
  lastName: string;
  dateOfBirth: Date | string | null;
}) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("Application security is not configured.");
  const date = input.dateOfBirth instanceof Date ? input.dateOfBirth.toISOString().slice(0, 10) : input.dateOfBirth || "";
  const normalize = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();
  const identity = [normalize(input.firstName), normalize(input.lastName), date].join("|");
  return createHmac("sha256", secret).update(identity).digest("hex");
}
