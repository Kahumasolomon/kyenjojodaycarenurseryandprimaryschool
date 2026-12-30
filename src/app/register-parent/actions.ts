"use server";

import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { logAction } from "@/lib/audit";
import { del, get, put } from "@vercel/blob";
import { randomUUID } from "crypto";
import { getParentSecurityQuestionPrompt, normalizeSecurityAnswer } from "@/lib/parent-security-questions";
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

function isJpeg(bytes: Uint8Array) {
  return bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
}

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

async function loadVerifiedLearnerPhoto(photoUrl: string | null): Promise<string | null> {
  if (!photoUrl) return null;
  try {
    const pathname = new URL(photoUrl, "https://school.invalid").searchParams.get("pathname") || "";
    if (!/^learners\/[0-9a-f-]{36}-passport\.jpg$/i.test(pathname)) return null;
    const file = await get(pathname, { access: "private" });
    if (!file || file.statusCode !== 200) return null;
    const bytes = Buffer.from(await new Response(file.stream).arrayBuffer());
    if (bytes.length === 0 || bytes.length > 200 * 1024) return null;
    return `data:image/jpeg;base64,${bytes.toString("base64")}`;
  } catch (error) {
    console.error("Verified learner photo could not be loaded:", error);
    return null;
  }
}
export async function lookupParentRegistrationAction(formData: FormData) {
  try {
    const verified = await verifyAdmissionDetails(formData);
    if (!verified) return { error: "We could not verify those details. Check the learner's school admission number, date of birth, and the parent name and phone number recorded by the school.", learner: null };
    const photoDataUrl = await loadVerifiedLearnerPhoto(verified.learner.photoUrl);
    if (!photoDataUrl) {
      return {
        error: "The school record matches, but the learner photo is missing or unavailable. Please contact the school office to add or restore the learner photo before completing registration.",
        learner: null,
      };
    }
    return {
      error: null,
      learner: {
        name: [verified.learner.firstName, verified.learner.middleName, verified.learner.lastName].filter(Boolean).join(" "),
        admissionNo: verified.learner.admissionNo,
        classLevel: verified.learner.classLevel,
        stream: verified.learner.stream,
        photoDataUrl,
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
  const questionOne = String(formData.get("securityQuestionOne") || "");
  const questionTwo = String(formData.get("securityQuestionTwo") || "");
  const answerOne = normalizeSecurityAnswer(String(formData.get("securityAnswerOne") || ""));
  const answerTwo = normalizeSecurityAnswer(String(formData.get("securityAnswerTwo") || ""));
  if (!getParentSecurityQuestionPrompt(questionOne) || !getParentSecurityQuestionPrompt(questionTwo) || questionOne === questionTwo) {
    return { error: "The assigned recovery questions are invalid. Refresh the page and try again.", success: false };
  }
  if (answerOne.length < 3 || answerTwo.length < 3 || answerOne.length > 100 || answerTwo.length > 100) {
    return { error: "Enter answers between 3 and 100 characters.", success: false };
  }
  const photoEntry = formData.get("profilePhoto");
  const profilePhoto = photoEntry instanceof File && photoEntry.size > 0 ? photoEntry : null;
  if (profilePhoto && (profilePhoto.type !== "image/jpeg" || profilePhoto.size > 100 * 1024)) {
    return { error: "Your profile photo must be a JPEG image no larger than 100 KB.", success: false };
  }
  if (profilePhoto) {
    const photoBytes = new Uint8Array(await profilePhoto.arrayBuffer());
    if (!isJpeg(photoBytes)) return { error: "The uploaded profile photo is not a valid JPEG image.", success: false };
  }

  try {
    const verified = await verifyAdmissionDetails(formData);
    if (!verified) return { error: "We could not verify those details. Check them and try again, or contact the school office for help.", success: false };

    const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    const userId = randomUUID();
    const [passwordHash, answerOneHash, answerTwoHash] = await Promise.all([
      hashPassword(password),
      hashPassword(answerOne),
      hashPassword(answerTwo),
    ]);
    const parentName = String(formData.get("parentName") || "").trim();
    const parentPhone = cleanPhone(String(formData.get("phone") || ""));
    const location = Object.fromEntries(["country","region","district","county","subcounty","parish","village"].map((key) => [key, String(formData.get(key) || "").trim() || null]));
    let reusedExistingAccount = false;
    const guardian = await prisma.$transaction(async (tx) => {
      // The admission details above verify this exact adult against this exact
      // learner. Reuse that adult's existing parent account across children,
      // rather than creating a second account for each different co-parent.
      const matchingAccounts = await tx.guardianProfile.findMany({
        where: {
          phone: parentPhone,
          user: { is: { role: "PARENT", name: { equals: parentName, mode: "insensitive" } } },
        },
        select: { id: true, userId: true },
        take: 3,
      });
      if (matchingAccounts.length > 1) throw new Error("PARENT_ACCOUNT_MATCH_NEEDS_REVIEW");
      if (matchingAccounts.length === 1) {
        const accountProfile = matchingAccounts[0];
        if (existingUser && existingUser.id !== accountProfile.userId) throw new Error("PARENT_EMAIL_ALREADY_IN_USE");
        reusedExistingAccount = true;
        await tx.learnerGuardian.createMany({
          data: [{ learnerId: verified.learner.id, guardianId: accountProfile.id }],
          skipDuplicates: true,
        });
        // Remove only this learner's duplicate, unclaimed admission placeholder.
        const placeholder = await tx.guardianProfile.findFirst({
          where: {
            phone: parentPhone,
            userId: null,
            learners: { some: { learnerId: verified.learner.id } },
          },
          select: { id: true },
        });
        if (placeholder && placeholder.id !== accountProfile.id) {
          await tx.learnerGuardian.deleteMany({ where: { learnerId: verified.learner.id, guardianId: placeholder.id } });
          const remaining = await tx.learnerGuardian.count({ where: { guardianId: placeholder.id } });
          if (remaining === 0) await tx.guardianProfile.delete({ where: { id: placeholder.id } });
        }
        return accountProfile;
      }

      if (existingUser) throw new Error("PARENT_EMAIL_ALREADY_IN_USE");

      const existingGuardian = await tx.guardianProfile.findFirst({
        where: { phone: parentPhone, learners: { some: { learnerId: verified.learner.id } } },
        select: { id: true, userId: true },
      });
      if (existingGuardian?.userId) throw new Error("PARENT_ACCOUNT_ALREADY_EXISTS");

      if (existingGuardian) {
        return tx.guardianProfile.update({
          where: { id: existingGuardian.id },
          data: {
            relationship: verified.relationship,
            user: { create: {
              id: userId, name: parentName, email, passwordHash, role: "PARENT", status: "ACTIVE",
              securityQuestionOne: questionOne, securityAnswerOneHash: answerOneHash,
              securityQuestionTwo: questionTwo, securityAnswerTwoHash: answerTwoHash,
              ...location,
            } },
          },
          select: { id: true, userId: true },
        });
      }

      return tx.guardianProfile.create({
        data: {
          phone: parentPhone,
          relationship: verified.relationship,
          user: { create: {
            id: userId, name: parentName, email, passwordHash, role: "PARENT", status: "ACTIVE",
            securityQuestionOne: questionOne, securityAnswerOneHash: answerOneHash,
            securityQuestionTwo: questionTwo, securityAnswerTwoHash: answerTwoHash,
            ...location,
          } },
          learners: { create: { learner: { connect: { id: verified.learner.id } } } },
        },
        select: { id: true, userId: true },
      });
    });

    let photoSaved = false;
    if (!reusedExistingAccount && profilePhoto && guardian.userId) {
      let uploadedPathname: string | null = null;
      try {
        const bytes = Buffer.from(await profilePhoto.arrayBuffer());
        const blob = await put(`profile-photos/${guardian.userId}/profile-photo.jpg`, bytes, {
          access: "private", addRandomSuffix: true, contentType: "image/jpeg",
        });
        uploadedPathname = blob.pathname;
        await prisma.user.update({
          where: { id: guardian.userId },
          data: { photoUrl: `/api/profile/photo/file?pathname=${encodeURIComponent(blob.pathname)}` },
        });
        photoSaved = true;
      } catch (photoError) {
        if (uploadedPathname) {
          try { await del(uploadedPathname); } catch (cleanupError) { console.error("Registration profile photo cleanup failed:", cleanupError); }
        }
        console.error("Parent registration profile photo could not be saved:", photoError);
      }
    }
    if (guardian.userId) {
      await logAction(guardian.userId, "PARENT_SELF_REGISTER", `Parent ${parentName} registered and verified learner ${verified.learner.admissionNo}`);
      await sendNotificationToAdmins(
        "Parent registered a learner",
        `${parentName} completed parent portal registration or linked a learner to an existing account. Learner: ${verified.learner.firstName} ${verified.learner.lastName} (${verified.learner.admissionNo}).`,
        "/admin/parents",
      );
    }
    return {
      error: null,
      success: true,
      message: reusedExistingAccount
        ? "This child has been linked to your existing parent account. Sign in using the email address and password you already use. Your existing recovery questions and profile photo have not been changed."
        : photoSaved
          ? "Your parent account is active and your profile photo has been saved. You can now sign in using the email address and password you created."
          : profilePhoto
            ? "Your parent account is active. Your profile photo could not be saved this time; you can upload it later in Profile Settings."
            : "Your parent account is active. You can now sign in using the email address and password you created.",
    };
  } catch (error) {
    if (error instanceof Error && error.message === "PARENT_EMAIL_ALREADY_IN_USE") {
      return { error: "That email address is already in use by another account. Sign in with the correct parent account or use a different email address.", success: false };
    }
    if (error instanceof Error && error.message === "PARENT_ACCOUNT_ALREADY_EXISTS") {
      return { error: "A parent portal account is already linked to these details. Please sign in or use Forgot your password.", success: false };
    }
    if (error instanceof Error && error.message === "PARENT_ACCOUNT_MATCH_NEEDS_REVIEW") {
      return { error: "More than one parent account matches these admission details. Please contact the school office to verify and link the correct account.", success: false };
    }
    console.error("Parent registration failed:", error);
    return { error: "We could not submit your registration. Please try again or contact the school office.", success: false };
  }
}
