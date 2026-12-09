"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function saveFeeStructureAction(formData: FormData) {
  await requireAdmin();
  const classLevel = String(formData.get("classLevel") || "");
  const term = String(formData.get("term") || "");
  const amount = parseInt(String(formData.get("amount") || "0"), 10);
  const yearId = String(formData.get("yearId") || "");

  if (!classLevel || !term || isNaN(amount)) return;

  await prisma.feeStructure.upsert({
    where: { classLevel_term_academicYearId: { classLevel, term, academicYearId: yearId || null } },
    update: { amount },
    create: { classLevel, term, amount, academicYearId: yearId || null }
  });

  revalidatePath("/admin/finance/settings");
}