"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function createYearAction(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  if (!name) return;

  try {
    await prisma.academicYear.create({ data: { name, isCurrent: false } });
  } catch (error) {
    console.error("Failed to create year", error);
  }
  revalidatePath("/admin/settings/academic-years");
}

export async function setCurrentYearAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return;

  try {
    // Remove current flag from all years
    await prisma.academicYear.updateMany({ data: { isCurrent: false } });
    // Set the new current year
    await prisma.academicYear.update({ where: { id }, data: { isCurrent: true } });
  } catch (error) {
    console.error("Failed to set current year", error);
  }
  revalidatePath("/admin/settings/academic-years");
  revalidatePath("/admin/learners");
}