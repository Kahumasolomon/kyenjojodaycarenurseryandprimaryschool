"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAction } from "@/lib/audit";

function normalize(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function digits(value: string) {
  return value.replace(/\D/g, "");
}

export async function linkAdditionalLearnerAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") redirect("/login");

  const admissionNo = String(formData.get("admissionNo") || "").trim().toUpperCase();
  const dobRaw = String(formData.get("dateOfBirth") || "").trim();
  if (!admissionNo || !/^\d{4}-\d{2}-\d{2}$/.test(dobRaw)) redirect("/parent?childLinkError=details");

  const dob = new Date(dobRaw + "T00:00:00.000Z");
  if (!Number.isFinite(dob.getTime()) || dob.toISOString().slice(0, 10) !== dobRaw) redirect("/parent?childLinkError=details");

  const guardian = await prisma.guardianProfile.findUnique({
    where: { userId: user.id },
    select: { id: true, phone: true },
  });
  if (!guardian?.phone) redirect("/parent?childLinkError=profile");

  const learner = await prisma.learnerProfile.findFirst({
    where: { admissionNo, dateOfBirth: dob, status: "ACTIVE" },
    select: { id: true, admissionNo: true, fatherName: true, fatherPhone: true, motherName: true, motherPhone: true },
  });
  if (!learner) redirect("/parent?childLinkError=verification");

  const parentName = normalize(user.name);
  const parentPhone = digits(guardian.phone);
  const fatherMatch = Boolean(learner.fatherName && normalize(learner.fatherName) === parentName && digits(learner.fatherPhone || "") === parentPhone);
  const motherMatch = Boolean(learner.motherName && normalize(learner.motherName) === parentName && digits(learner.motherPhone || "") === parentPhone);
  if (!fatherMatch && !motherMatch) redirect("/parent?childLinkError=verification");

  await prisma.learnerGuardian.createMany({
    data: [{ learnerId: learner.id, guardianId: guardian.id }],
    skipDuplicates: true,
  });
  await logAction(user.id, "PARENT_LINK_LEARNER", `Parent ${user.name} linked learner ${learner.id} (${learner.admissionNo})`);
  revalidatePath("/parent");
  redirect("/parent?childLinked=1");
}
