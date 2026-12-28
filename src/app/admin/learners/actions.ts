"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { hashPassword } from "@/lib/auth";
import { logAction } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isConfiguredStream } from "@/lib/streams";

export type LearnerState = { error: string | null; success: boolean };

function validateAdmissionContacts(formData: FormData): string | null {
  const fields = ["fatherPhone", "motherPhone", "emergencyPhone", "lc1Contact"];
  const entered = fields.map((field) => String(formData.get(field) || "").trim()).filter(Boolean);
  const primary = ["fatherPhone", "motherPhone", "emergencyPhone"]
    .some((field) => String(formData.get(field) || "").trim());
  if (!primary) return "Enter at least one parent or emergency contact number.";
  if (entered.some((phone) => !/^\\d{10}$/.test(phone))) {
    return "Every entered contact number must contain exactly 10 digits.";
  }
  return null;
}

function validateLearnerPhotoUrl(value: string): string | null {
  try {
    const base = "https://school.invalid";
    const url = new URL(value, base);
    if (url.origin === base) {
      const pathname = url.searchParams.get("pathname") || "";
      if (
        url.pathname !== "/api/learners/photo/upload" ||
        !new RegExp("^learners/[0-9a-f-]{36}-passport[.]jpg$", "i").test(pathname) ||
        [...url.searchParams.keys()].some((key) => key !== "pathname")
      ) return null;
      return url.pathname + url.search;
    }
    if (
      url.protocol !== "https:" ||
      !url.hostname.endsWith(".public.blob.vercel-storage.com") ||
      !url.pathname.startsWith("/learners/") ||
      url.pathname.includes("..")
    ) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export async function createLearnerAction(_prev: LearnerState, formData: FormData): Promise<LearnerState> {
  const admin = await requireAdmin();

  let admissionNo = String(formData.get("admissionNo") || "").trim();
  const firstName = String(formData.get("firstName") || "").trim();
  const lastName = String(formData.get("lastName") || "").trim();
  const classLevel = String(formData.get("classLevel") || "").trim();

  // FALLBACK: Auto-generate if left blank
  if (!admissionNo) {
    const lastLearner = await prisma.learnerProfile.findFirst({ orderBy: { admissionDate: "desc" } });
    if (lastLearner && lastLearner.admissionNo) {
      const match = lastLearner.admissionNo.match(/\d+$/);
      if (match) {
        const lastNum = parseInt(match[0], 10);
        admissionNo = `KDC${(lastNum + 1).toString().padStart(3, '0')}`;
      } else {
        admissionNo = "KDC001";
      }
    } else {
      admissionNo = "KDC001";
    }
  }

  if (!firstName || !lastName || !classLevel) {
    return { error: "First Name, Last Name, and Class are required.", success: false };
  }
  const contactError = validateAdmissionContacts(formData);
  if (contactError) return { error: contactError, success: false };
  const stream = String(formData.get("stream") || "").trim();
  if (stream && !(await isConfiguredStream(classLevel, stream))) {
    return { error: "Choose a stream created by Admin for the selected class.", success: false };
  }

  const photoUrlInput = String(formData.get("photoUrl") || "").trim();
  const photoUrl = photoUrlInput ? validateLearnerPhotoUrl(photoUrlInput) : null;
  if (photoUrlInput && !photoUrl) {
    return { error: "The uploaded photo link is invalid. Please upload the photo again.", success: false };
  }

  const dobRaw = String(formData.get("dateOfBirth") || "");
  const dateOfBirth = dobRaw ? new Date(dobRaw) : null;

  const appDateRaw = String(formData.get("applicationDate") || "");
  const applicationDate = appDateRaw ? new Date(appDateRaw) : new Date();

  const admDateRaw = String(formData.get("admissionDate") || "");
  const admissionDate = admDateRaw ? new Date(admDateRaw) : new Date();
  const admissionCalendarYear = await prisma.academicYear.findFirst({
    where: { startDate: { lte: admissionDate }, endDate: { gte: admissionDate } },
    include: { terms: true },
  });
  const admissionCalendarTerm = admissionCalendarYear?.terms.find((term) =>
    term.startDate && term.endDate && term.startDate <= admissionDate && term.endDate >= admissionDate
  );

  const data = {
    admissionNo, firstName, lastName, classLevel, photoUrl, dateOfBirth, admissionDate, applicationDate,
    admissionAcademicYearId: admissionCalendarYear?.id || null,
    admissionTermId: admissionCalendarTerm?.id || null,
    boardingStatus: String(formData.get("boardingStatus") || "DAY"),
    canGoHomeAlone: formData.get("canGoHomeAlone") === "on",
    status: String(formData.get("status") || "ACTIVE"),
    medicalAlert: String(formData.get("medicalAlert") || ""),
    house: String(formData.get("house") || ""),
    middleName: String(formData.get("middleName") || ""),
    sex: String(formData.get("sex") || ""),
    religion: String(formData.get("religion") || ""),
    nationality: String(formData.get("nationality") || ""),
    stream,
    busRoute: String(formData.get("busRoute") || ""),
    country: String(formData.get("country") || ""),
    district: String(formData.get("district") || ""),
    subcounty: String(formData.get("subcounty") || ""),
    parish: String(formData.get("parish") || ""),
    village: String(formData.get("village") || ""),
    lc1Name: String(formData.get("lc1Name") || ""),
    lc1Contact: String(formData.get("lc1Contact") || ""),
    sickness: String(formData.get("sickness") || ""),
    allergies: String(formData.get("allergies") || ""),
    specialNeeds: String(formData.get("specialNeeds") || ""),
    bloodGroup: String(formData.get("bloodGroup") || ""),
    emergencyName: String(formData.get("emergencyName") || ""),
    emergencyPhone: String(formData.get("emergencyPhone") || ""),
    fatherName: String(formData.get("fatherName") || ""),
    fatherPhone: String(formData.get("fatherPhone") || ""),
    fatherOccupation: String(formData.get("fatherOccupation") || ""),
    motherName: String(formData.get("motherName") || ""),
    motherPhone: String(formData.get("motherPhone") || ""),
    motherOccupation: String(formData.get("motherOccupation") || ""),
    previousSchool: String(formData.get("previousSchool") || ""),
    lastClass: String(formData.get("lastClass") || ""),
    reasonForTransfer: String(formData.get("reasonForTransfer") || ""),
  };

  try {
    await prisma.$transaction(async (tx) => {
      const learner = await tx.learnerProfile.create({ data });
      const currentYear = await tx.academicYear.findFirst({ where: { isCurrent: true }, select: { id: true } });
      if (currentYear) {
        await tx.enrollment.create({
          data: {
            learnerId: learner.id,
            academicYearId: currentYear.id,
            classLevel,
            stream: data.stream || null,
            status: data.status,
          },
        });
      }
    });
    await logAction(admin.id, "ADMIT_LEARNER", `Admitted ${firstName} ${lastName} (${admissionNo})`);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return { error: `Admission Number "${admissionNo}" already exists. Please change it and try again.`, success: false };
    }
    return { error: "Could not admit learner. Try again.", success: false };
  }

  revalidatePath("/admin/learners");
  return { error: null, success: true };
}

export async function updateLearnerAction(_prev: LearnerState, formData: FormData): Promise<LearnerState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return { error: "Missing ID.", success: false };

  const firstName = String(formData.get("firstName") || "").trim();
  const lastName = String(formData.get("lastName") || "").trim();
  const admissionNo = String(formData.get("admissionNo") || "").trim();
  if (!firstName || !lastName || !admissionNo) return { error: "Admission number, first name, and last name are required.", success: false };
  const existingLearner = await prisma.learnerProfile.findUnique({ where: { id }, select: { classLevel: true, stream: true } });
  if (!existingLearner) return { error: "Learner record not found.", success: false };
  const requestedClassLevel = String(formData.get("classLevel") || "").trim();
  const requestedStream = String(formData.get("stream") || "").trim();
  if (requestedClassLevel && requestedClassLevel !== existingLearner.classLevel) {
    return { error: "Class changes must go through the Learner Progression workflow so parent response and approval history are preserved.", success: false };
  }
  const contactError = validateAdmissionContacts(formData);
  if (contactError) return { error: contactError, success: false };
  if (requestedStream && requestedStream !== (existingLearner.stream || "") && !(await isConfiguredStream(existingLearner.classLevel, requestedStream))) {
    return { error: "Choose a stream created by Admin for this learner's current class.", success: false };
  }
  
  const photoUrlInput = String(formData.get("photoUrl") || "").trim();
  const existingPhoto = String(formData.get("existingPhoto") || "").trim();
  const isNewPhoto = Boolean(photoUrlInput && photoUrlInput !== existingPhoto);
  const photoUrl = isNewPhoto
    ? validateLearnerPhotoUrl(photoUrlInput)
    : existingPhoto || null;
  if (isNewPhoto && !photoUrl) {
    return { error: "The uploaded photo link is invalid. Please upload the photo again.", success: false };
  }

  const dobRaw = String(formData.get("dateOfBirth") || "");
  const dateOfBirth = dobRaw ? new Date(dobRaw) : null;

  const appDateRaw = String(formData.get("applicationDate") || "");
  const applicationDate = appDateRaw ? new Date(appDateRaw) : new Date();

  const admDateRaw = String(formData.get("admissionDate") || "");
  const admissionDate = admDateRaw ? new Date(admDateRaw) : new Date();
  const admissionCalendarYear = await prisma.academicYear.findFirst({
    where: { startDate: { lte: admissionDate }, endDate: { gte: admissionDate } },
    include: { terms: true },
  });
  const admissionCalendarTerm = admissionCalendarYear?.terms.find((term) =>
    term.startDate && term.endDate && term.startDate <= admissionDate && term.endDate >= admissionDate
  );

  const data = {
    firstName, lastName, photoUrl, dateOfBirth, admissionDate, applicationDate,
    admissionAcademicYearId: admissionCalendarYear?.id || null,
    admissionTermId: admissionCalendarTerm?.id || null,
    boardingStatus: String(formData.get("boardingStatus") || "DAY"),
    canGoHomeAlone: formData.get("canGoHomeAlone") === "on",
    status: String(formData.get("status") || "ACTIVE"),
    medicalAlert: String(formData.get("medicalAlert") || ""),
    house: String(formData.get("house") || ""),
    admissionNo,
    classLevel: existingLearner.classLevel,
    middleName: String(formData.get("middleName") || ""),
    sex: String(formData.get("sex") || ""),
    religion: String(formData.get("religion") || ""),
    nationality: String(formData.get("nationality") || ""),
    stream: requestedStream,
    busRoute: String(formData.get("busRoute") || ""),
    country: String(formData.get("country") || ""),
    district: String(formData.get("district") || ""),
    subcounty: String(formData.get("subcounty") || ""),
    parish: String(formData.get("parish") || ""),
    village: String(formData.get("village") || ""),
    lc1Name: String(formData.get("lc1Name") || ""),
    lc1Contact: String(formData.get("lc1Contact") || ""),
    sickness: String(formData.get("sickness") || ""),
    allergies: String(formData.get("allergies") || ""),
    specialNeeds: String(formData.get("specialNeeds") || ""),
    bloodGroup: String(formData.get("bloodGroup") || ""),
    emergencyName: String(formData.get("emergencyName") || ""),
    emergencyPhone: String(formData.get("emergencyPhone") || ""),
    fatherName: String(formData.get("fatherName") || ""),
    fatherPhone: String(formData.get("fatherPhone") || ""),
    fatherOccupation: String(formData.get("fatherOccupation") || ""),
    motherName: String(formData.get("motherName") || ""),
    motherPhone: String(formData.get("motherPhone") || ""),
    motherOccupation: String(formData.get("motherOccupation") || ""),
    previousSchool: String(formData.get("previousSchool") || ""),
    lastClass: String(formData.get("lastClass") || ""),
    reasonForTransfer: String(formData.get("reasonForTransfer") || ""),
  };

  try {
    await prisma.$transaction(async (tx) => {
      await tx.learnerProfile.update({ where: { id }, data });
      const currentYear = await tx.academicYear.findFirst({ where: { isCurrent: true }, select: { id: true } });
      if (currentYear) {
        await tx.enrollment.upsert({
          where: { learnerId_academicYearId: { learnerId: id, academicYearId: currentYear.id } },
          create: {
            learnerId: id,
            academicYearId: currentYear.id,
            classLevel: data.classLevel,
            stream: data.stream || null,
            status: data.status,
          },
          update: {
            classLevel: data.classLevel,
            stream: data.stream || null,
            status: data.status,
          },
        });
      }
    });
    await logAction(admin.id, "EDIT_LEARNER", `Edited ${firstName} ${lastName} (${data.admissionNo})`);
  } catch (error: any) {
    if (error.code === 'P2002') return { error: "Admission Number already exists.", success: false };
    return { error: "Could not update learner.", success: false };
  }

  revalidatePath("/admin/learners");
  return { error: null, success: true };
}

export async function deleteLearnerAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") || "");
  if (id) {
    const learner = await prisma.learnerProfile.findUnique({ where: { id } });
    if (learner) {
      await prisma.learnerProfile.delete({ where: { id } }).catch(() => {});
      await logAction(admin.id, "DELETE_LEARNER", `Deleted ${learner.firstName} ${learner.lastName}`);
    }
  }
  revalidatePath("/admin/learners");
  redirect("/admin/learners");
}

export async function createLearnerLoginAction(formData: FormData) {
  const admin = await requireAdmin();
  const learnerId = String(formData.get("id") || "");
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!learnerId || !email || !password) return;

  try {
    const passwordHash = await hashPassword(password);
    const learner = await prisma.learnerProfile.update({
      where: { id: learnerId },
      data: { user: { create: { name: "Learner", email, passwordHash, role: "LEARNER" } } }
    });
    await logAction(admin.id, "CREATE_LEARNER_LOGIN", `Created login for ${learner.firstName} (${email})`);
  } catch (error) {
    console.error("Failed to create login", error);
  }
  revalidatePath("/admin/learners");
}