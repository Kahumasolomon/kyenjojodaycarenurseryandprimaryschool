"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { verifyPassword } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export type FeeActionState = { error: string | null; success: boolean };

async function checkAdminPassword(password: string) {
  const admin = await requireAdmin();
  return await verifyPassword(password, admin.passwordHash);
}

export async function createFeeStructureAction(_prev: FeeActionState, formData: FormData): Promise<FeeActionState> {
  await requireAdmin();
  
  const classLevel = String(formData.get("classLevel") || "");
  const academicTermId = String(formData.get("academicTermId") || "").trim();
  const amount = parseInt(String(formData.get("amount") || "0"), 10);
  const boardingStatus = String(formData.get("boardingStatus") || "DAY");
  const yearId = String(formData.get("yearId") || "");

  if (!classLevel || !academicTermId || isNaN(amount) || amount <= 0) {
    return { error: "Choose a class and configured academic term, then enter a valid amount.", success: false };
  }
  const academicTerm = await prisma.academicTerm.findUnique({ where: { id: academicTermId }, select: { id: true, name: true, academicYearId: true } });
  if (!academicTerm) return { error: "The selected academic term is no longer available.", success: false };
  const term = academicTerm.name;
  const yearId = academicTerm.academicYearId;

  const existing = await prisma.feeStructure.findFirst({
    where: { 
      classLevel, 
      term: { equals: term, mode: "insensitive" }, 
      boardingStatus,
      academicYearId: yearId || null 
    }
  });

  if (existing) {
    return { error: `A fee for ${classLevel} - ${term} (${boardingStatus}) already exists.`, success: false };
  }

  try {
    await prisma.feeStructure.create({
      data: { classLevel, term, amount, boardingStatus, academicYearId: yearId }
    });
    revalidatePath("/admin/finance/settings");
    revalidatePath("/admin/finance");
    return { error: null, success: true };
  } catch (error) {
    return { error: "Failed to save fee structure.", success: false };
  }
}

export async function updateFeeStructureAction(_prev: FeeActionState, formData: FormData): Promise<FeeActionState> {
  await requireAdmin();

  const id = String(formData.get("id") || "");
  const amount = parseInt(String(formData.get("amount") || "0"), 10);
  const password = String(formData.get("password") || "");

  if (!id || isNaN(amount) || amount <= 0) return { error: "Invalid data provided.", success: false };

  const isPasswordValid = await checkAdminPassword(password);
  if (!isPasswordValid) {
    return { error: "Incorrect admin password. Action blocked.", success: false };
  }

  try {
    await prisma.feeStructure.update({ where: { id }, data: { amount } });
    revalidatePath("/admin/finance/settings");
    revalidatePath("/admin/finance");
    return { error: null, success: true };
  } catch (error) {
    return { error: "Failed to update fee structure.", success: false };
  }
}

export async function deleteFeeStructureAction(_prev: FeeActionState, formData: FormData): Promise<FeeActionState> {
  await requireAdmin();

  const id = String(formData.get("id") || "");
  const password = String(formData.get("password") || "");

  if (!id) return { error: "Invalid ID.", success: false };

  const isPasswordValid = await checkAdminPassword(password);
  if (!isPasswordValid) {
    return { error: "Incorrect admin password. Action blocked.", success: false };
  }

  try {
    await prisma.feeStructure.delete({ where: { id } });
    revalidatePath("/admin/finance/settings");
    revalidatePath("/admin/finance");
    return { error: null, success: true };
  } catch (error) {
    return { error: "Failed to delete fee structure.", success: false };
  }
}