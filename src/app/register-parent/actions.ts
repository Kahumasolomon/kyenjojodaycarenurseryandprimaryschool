"use server";

import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { sendNotificationToAdmins } from "@/lib/notifications";

export type ParentRegistrationState = { error: string | null; success: boolean; message?: string };

type VerifiedLearner = {
  id: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  admissionNo: string;
  classLevel: string;
  stream: string | null;
  photoUrl: string | null;
  fatherName: string | null;
  fatherPhone: string | null;
  motherName: string | null;
  motherPhone: string | null;
};

function cleanName(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function cleanPhone(value: string) {
  return value.replace(/\D/g, "");
}

async function verifyAdmissionDetails(formData: FormData): Promise<{ learner: VerifiedLearner; relationship: string } | null> {
  const admissionNo = String(formData.get("admissionNo") || "").trim().toUpperCase();
  const dobRaw = String(formData.get("dateOfBirth") || "").trim();
  const parentName = String(formData.get("parentName") || "").trim();
  const phone = cleanPhone(String(formData.get("phone") || ""));

  if (!admissionNo || !/^\d{4}-\d{2}-\d{2}$/.test(dobRaw) || !parentName || !/^\d{10}$/.test(phone)) return null;
  const dob = new Date(dobRaw + "T00:00:00.000Z");
  if (!Number.isFinite(dob.getTime()) || dob.toISOString().slice(0, 10) !== dobRaw) return null;

  const learner = await prisma.learnerProfile.findFirst({
    where: { admissionNo, dateOfBirth: dob, status: "ACTIVE" },
    select: {
      id: true, firstName: true, middleName: true, lastName: true, admissionNo: true,
      classLevel: true, stream: true, photoUrl: true,
      fatherName: true, fatherPhone: true, motherName: true, motherPhone: true,
    },
  }) as VerifiedLearner | null;

  if (!learner) return null;
  const name = cleanName(parentName);
  if (learner.fatherName && cleanName(learner.fatherName) === name && cleanPhone(learner.fatherPhone || "") === phone) {
    return { learner, relationship: "Father / Guardian" };
  }
  if (learner.motherName && cleanName(learner.motherName) === name && cleanPhone(learner.motherPhone || "") === phone) {
    return { learner, relationship: "Mother / Guardian" };
  }
  return null;
}

export async function lookupParentRegistrationAction(formData: FormData) {
  try {
    const verified = await verifyAdmissionDetails(formData);
    if (!verified) return { error: "We could not verify those details. Check the learner's school admission number, date of birth, and the parent name and phone number recorded by the school.", learner: null };
    return {
      error: null,
      learner: {
        name: [verified.learner.firstName, verified.learner.middleName, verified.learner.lastName].filter(Boolean).join(" "),
        admissionNo: verified.learner.admissionNo,
        classLevel: verified.learner.classLevel,
        stream: verified.learner.stream,
        photoUrl: verified.learner.photoUrl,
      },
    };
  } catch (error) {
    console.error("Parent registration lookup failed:", error);
    return { error: "We could not verify those details right now. Please try again.", learner: null };
  }
}

export async function registerParentAction(_prev: ParentRegistrationState, formData: FormData): Promise<ParentRegistrationState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return { error: "Enter a valid email address.", success: false };
  }
  if (password.length < 10) return { error: "Use a password with at least 10 characters.", success: false };
  if (password !== confirmPassword) return { error: "The passwords do not match.", success: false };

  try {
    const verified = await verifyAdmissionDetails(formData);
    if (!verified) return { error: "We could not verify those details. Check them and try again, or contact the school office for help.", success: false };

    const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existingUser) return { error: "That email address is already in use. Sign in or use Forgot your password.", success: false };

    const passwordHash = await hashPassword(password);
    const guardian = await prisma.$transaction(async (tx) => {
      const existingGuardian = await tx.guardianProfile.findFirst({
        where: { phone: cleanPhone(String(formData.get("phone") || "")), learners: { some: { learnerId: verified.learner.id } } },
        select: { id: true, userId: true },
      });
      if (existingGuardian?.userId) throw new Error("PARENT_ACCOUNT_ALREADY_EXISTS");

      if (existingGuardian) {
        return tx.guardianProfile.update({
          where: { id: existingGuardian.id },
          data: {
            relationship: verified.relationship,
            user: { create: { name: String(formData.get("parentName") || "").trim(), email, passwordHash, role: "PARENT", status: "PENDING" } },
          },
          select: { id: true },
        });
      }

      return tx.guardianProfile.create({
        data: {
          phone: cleanPhone(String(formData.get("phone") || "")),
          relationship: verified.relationship,
          user: { create: { name: String(formData.get("parentName") || "").trim(), email, passwordHash, role: "PARENT", status: "PENDING" } },
          learners: { create: { learner: { connect: { id: verified.learner.id } } } },
        },
        select: { id: true },
      });
    });

    await sendNotificationToAdmins(
      "New parent registration awaiting review",
      "A parent has submitted a portal registration request. Review the account and confirm the learner link before activating access.",
      "/admin/parents/" + guardian.id,
    );
    return { error: null, success: true, message: "Your registration has been received. The school office must review and approve your account before you can sign in." };
  } catch (error) {
    if (error instanceof Error && error.message === "PARENT_ACCOUNT_ALREADY_EXISTS") {
      return { error: "A parent portal account is already linked to these details. Please sign in or use Forgot your password.", success: false };
    }
    console.error("Parent registration failed:", error);
    return { error: "We could not submit your registration. Please try again or contact the school office.", success: false };
  }
}
