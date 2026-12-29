"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { hashPassword } from "@/lib/auth";
import { logAction } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isConfiguredStream } from "@/lib/streams";
import { admissionIdentityKey } from "@/lib/admission";

export type LearnerState = { error: string | null; success: boolean };

function validateAdmissionContacts(formData: FormData): string | null {
  const value = (field: string) => String(formData.get(field) || "").trim();
  const phoneFields = ["fatherPhone", "motherPhone", "emergencyPhone", "lc1Contact"];
  const entered = phoneFields.map(value).filter(Boolean);
  if (entered.some((phone) => !/^\d{10}$/.test(phone))) {
    return "Every entered contact number must contain exactly 10 digits.";
  }
  const fatherName = value("fatherName");
  const fatherPhone = value("fatherPhone");
  const motherName = value("motherName");
  const motherPhone = value("motherPhone");
  if (!(fatherName && fatherPhone) && !(motherName && motherPhone)) {
    return "Enter at least one parent or guardian full name together with their own contact number.";
  }
  if (Boolean(fatherName) !== Boolean(fatherPhone)) {
    return "Complete both the first guardian name and contact number, or leave both blank.";
  }
  if (Boolean(motherName) !== Boolean(motherPhone)) {
    return "Complete both the second guardian name and contact number, or leave both blank.";
  }
  if (Boolean(value("emergencyName")) !== Boolean(value("emergencyPhone"))) {
    return "Enter both the emergency contact name and phone number, or leave both blank.";
  }
  return null;
}

function validateRequiredAdmissionFields(formData: FormData, photoUrl: string | null): string | null {
  const value = (field: string) => String(formData.get(field) || "").trim();
  const admissionNo = value("admissionNo");
  const firstName = value("firstName");
  const lastName = value("lastName");
  const classLevel = value("classLevel");
  const sex = value("sex");
  const dobRaw = value("dateOfBirth");
  const admissionDateRaw = value("admissionDate");
  if (!firstName || !lastName || !classLevel || !sex || !dobRaw || !admissionDateRaw) {
    return "Complete all required learner identity, class and admission details.";
  }
  if (!["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"].includes(classLevel)) {
    return "Choose a valid class from the school list.";
  }
  if (!["Male", "Female"].includes(sex)) return "Choose the learner sex from the list.";
  const dob = new Date(dobRaw + "T00:00:00.000Z");
  const admissionDate = new Date(admissionDateRaw + "T00:00:00.000Z");
  if (!Number.isFinite(dob.getTime()) || dob.toISOString().slice(0, 10) !== dobRaw) return "Enter a valid date of birth.";
  if (!Number.isFinite(admissionDate.getTime()) || admissionDate.toISOString().slice(0, 10) !== admissionDateRaw) return "Enter a valid admission date.";
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  if (dob > today) return "Date of birth cannot be in the future.";
  if (!photoUrl) return "A learner passport photo is required before admission can be saved.";
  return validateAdmissionContacts(formData);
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

  // Generate a temporary school admission number when one is not supplied.
  // The original admission number remains on the learner record when a government LIN is added later.
  if (!admissionNo) {
    const existingNumbers = await prisma.learnerProfile.findMany({
      where: { admissionNo: { startsWith: "KDC" } },
      select: { admissionNo: true },
    });
    const highestNumber = existingNumbers.reduce((highest, learner) => {
      const match = learner.admissionNo.match(/^KDC(\d+)$/i);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);
    admissionNo = `KDC${String(highestNumber + 1).padStart(3, "0")}`;
  }

  if (!firstName || !lastName || !classLevel) {
    return { error: "First Name, Last Name, and Class are required.", success: false };
  }
  const stream = String(formData.get("stream") || "").trim();
  if (stream && !(await isConfiguredStream(classLevel, stream))) {
    return { error: "Choose a stream created by Admin for the selected class.", success: false };
  }

  const photoUrlInput = String(formData.get("photoUrl") || "").trim();
  const photoUrl = photoUrlInput ? validateLearnerPhotoUrl(photoUrlInput) : null;
  if (photoUrlInput && !photoUrl) {
    return { error: "The uploaded photo link is invalid. Please upload the photo again.", success: false };
  }
  const requiredError = validateRequiredAdmissionFields(formData, photoUrl);
  if (requiredError) return { error: requiredError, success: false };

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
    region: String(formData.get("region") || ""),
    district: String(formData.get("district") || ""),
    county: String(formData.get("county") || ""),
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

  const sameLearner = await prisma.learnerProfile.findFirst({ where: { firstName: { equals: data.firstName, mode: "insensitive" }, lastName: { equals: data.lastName, mode: "insensitive" }, dateOfBirth: data.dateOfBirth }, select: { admissionNo: true } });
  if (sameLearner) return { error: `A learner with these identity details already exists (${sameLearner.admissionNo}). Review the existing learner record instead of creating a duplicate.`, success: false };

  const pendingIdentity = admissionIdentityKey({ firstName: data.firstName, lastName: data.lastName, dateOfBirth: data.dateOfBirth });
  const matchingApplication = await prisma.admissionApplication.findUnique({ where: { pendingIdentityKey: pendingIdentity }, select: { applicationNo: true } });
  if (matchingApplication) return { error: `A matching online application (${matchingApplication.applicationNo}) is waiting for review. Open Admin → Learners → Pending Applications and resolve it before creating a second learner record.`, success: false };

  try {
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${pendingIdentity}, 0))`;
      const duplicateLearner = await tx.learnerProfile.findFirst({
        where: { firstName: { equals: data.firstName, mode: "insensitive" }, lastName: { equals: data.lastName, mode: "insensitive" }, dateOfBirth: data.dateOfBirth },
        select: { admissionNo: true },
      });
      if (duplicateLearner) throw new Error(`A learner with these identity details already exists (${duplicateLearner.admissionNo}).`);
      const onlineApplication = await tx.admissionApplication.findUnique({ where: { pendingIdentityKey: pendingIdentity }, select: { applicationNo: true } });
      if (onlineApplication) throw new Error(`A matching online application (${onlineApplication.applicationNo}) is waiting for review.`);
      const learner = await tx.learnerProfile.create({ data });
      const guardianDetails = [
        { name: data.fatherName, phone: data.fatherPhone, relationship: "Father / Guardian" },
        { name: data.motherName, phone: data.motherPhone, relationship: "Mother / Guardian" },
      ];
      const linkedGuardianKeys = new Set<string>();
      for (const guardian of guardianDetails) {
        const guardianName = guardian.name.trim();
        const guardianPhone = guardian.phone.trim();
        if (!guardianName || !guardianPhone) continue;
        const key = guardianName.toLocaleLowerCase() + "|" + guardianPhone;
        if (linkedGuardianKeys.has(key)) continue;
        linkedGuardianKeys.add(key);
        const matchingParents = await tx.guardianProfile.findMany({
          where: {
            phone: guardianPhone,
            user: { is: { role: "PARENT", name: { equals: guardianName, mode: "insensitive" } } },
          },
          select: { id: true },
          take: 2,
        });
        // Only attach automatically when the admission record identifies one
        // unambiguous existing parent account. Duplicate accounts need Admin review.
        if (matchingParents.length === 1) {
          await tx.learnerGuardian.create({ data: { learnerId: learner.id, guardianId: matchingParents[0].id } });
        } else {
          await tx.guardianProfile.create({
            data: {
              phone: guardianPhone,
              relationship: guardian.relationship,
              learners: { create: { learner: { connect: { id: learner.id } } } },
            },
          });
        }
      }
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
  const existingLearner = await prisma.learnerProfile.findUnique({
    where: { id },
    select: {
      classLevel: true, stream: true,
      fatherName: true, fatherPhone: true, motherName: true, motherPhone: true,
    },
  });
  if (!existingLearner) return { error: "Learner record not found.", success: false };
  const requestedClassLevel = String(formData.get("classLevel") || "").trim();
  const requestedStream = String(formData.get("stream") || "").trim();
  if (requestedClassLevel && requestedClassLevel !== existingLearner.classLevel) {
    return { error: "Class changes must go through the Learner Progression workflow so parent response and approval history are preserved.", success: false };
  }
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
  const requiredError = validateRequiredAdmissionFields(formData, photoUrl);
  if (requiredError) return { error: requiredError, success: false };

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
    region: String(formData.get("region") || ""),
    district: String(formData.get("district") || ""),
    county: String(formData.get("county") || ""),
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

      // Guardian relationships are per learner. Remove a link automatically
      // only when it represents one of the learner's previous admission contacts
      // and that exact name/phone pair was changed or removed. Other authorised
      // guardians and links belonging to other learners remain untouched.
      const previousContacts = [
        { name: existingLearner.fatherName || "", phone: existingLearner.fatherPhone || "" },
        { name: existingLearner.motherName || "", phone: existingLearner.motherPhone || "" },
      ].filter((contact) => contact.name.trim() && contact.phone.trim());
      const currentContacts = [
        { name: data.fatherName.trim(), phone: data.fatherPhone.trim(), relationship: "Father / Guardian" },
        { name: data.motherName.trim(), phone: data.motherPhone.trim(), relationship: "Mother / Guardian" },
      ].filter((contact) => contact.name && contact.phone);
      const normalizeName = (value: string) => value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
      const normalizePhone = (value: string) => value.replace(/\D/g, "");
      const linkedGuardians = await tx.learnerGuardian.findMany({
        where: { learnerId: id },
        include: { guardian: { select: { id: true, phone: true, user: { select: { name: true, role: true } } } } },
      });
      for (const link of linkedGuardians) {
        const linkedPhone = normalizePhone(link.guardian.phone || "");
        const linkedName = link.guardian.user?.name || "";
        const wasAdmissionContact = previousContacts.some((contact) =>
          normalizePhone(contact.phone) === linkedPhone &&
          (!linkedName || normalizeName(contact.name) === normalizeName(linkedName))
        );
        const remainsAdmissionContact = currentContacts.some((contact) =>
          normalizePhone(contact.phone) === linkedPhone &&
          (!linkedName || normalizeName(contact.name) === normalizeName(linkedName))
        );
        if (wasAdmissionContact && !remainsAdmissionContact) {
          await tx.learnerGuardian.delete({
            where: { learnerId_guardianId: { learnerId: id, guardianId: link.guardianId } },
          });
        }
      }

      const refreshedLinks = await tx.learnerGuardian.findMany({
        where: { learnerId: id },
        include: { guardian: { select: { id: true, phone: true, user: { select: { name: true, role: true } } } } },
      });
      for (const contact of currentContacts) {
        const phone = normalizePhone(contact.phone);
        const name = normalizeName(contact.name);
        const alreadyLinked = refreshedLinks.some((link) =>
          normalizePhone(link.guardian.phone || "") === phone &&
          (!link.guardian.user || (link.guardian.user.role === "PARENT" && normalizeName(link.guardian.user.name) === name))
        );
        if (alreadyLinked) continue;

        const matchingParentAccounts = await tx.guardianProfile.findMany({
          where: {
            phone,
            user: { is: { role: "PARENT", name: { equals: contact.name, mode: "insensitive" } } },
          },
          select: { id: true },
          take: 2,
        });
        if (matchingParentAccounts.length === 1) {
          await tx.learnerGuardian.createMany({
            data: [{ learnerId: id, guardianId: matchingParentAccounts[0].id }],
            skipDuplicates: true,
          });
        } else {
          const admissionPlaceholder = await tx.guardianProfile.findFirst({
            where: { phone, userId: null, learners: { some: { learnerId: id } } },
            select: { id: true },
          });
          if (!admissionPlaceholder) {
            await tx.guardianProfile.create({
              data: {
                phone,
                relationship: contact.relationship,
                learners: { create: { learner: { connect: { id } } } },
              },
            });
          }
        }
      }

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
  revalidatePath("/admin/parents");
  revalidatePath("/parent");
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