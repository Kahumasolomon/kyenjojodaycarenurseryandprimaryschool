"use server";

import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";
import { getParentSecurityQuestionPrompt, normalizeSecurityAnswer } from "@/lib/parent-security-questions";

export type RecoveryDetailsState = {
  error: string | null;
  challengeToken?: string;
  questionOne?: string;
  questionTwo?: string;
};

export type RecoveryAnswersState = { error: string | null; resetToken?: string };

const genericError = "We could not verify those details or answers. Check the information and try again, or contact the school office for identity verification.";
const hashToken = (value: string) => createHash("sha256").update(value).digest("hex");

export async function verifyParentRecoveryDetailsAction(
  _prev: RecoveryDetailsState,
  formData: FormData,
): Promise<RecoveryDetailsState> {
  const admissionNo = String(formData.get("admissionNo") || "").trim().toUpperCase();
  const dobRaw = String(formData.get("dateOfBirth") || "").trim();
  const parentName = String(formData.get("parentName") || "").trim().replace(/\\s+/g, " ");
  const phone = String(formData.get("phone") || "").replace(/\\D/g, "");
  if (!admissionNo || !/^\\d{4}-\\d{2}-\\d{2}$/.test(dobRaw) || !parentName || !/^\\d{10}$/.test(phone)) {
    return { error: genericError };
  }
  const dob = new Date(dobRaw + "T00:00:00.000Z");
  if (!Number.isFinite(dob.getTime()) || dob.toISOString().slice(0, 10) !== dobRaw) return { error: genericError };

  try {
    const learner = await prisma.learnerProfile.findFirst({
      where: { admissionNo, dateOfBirth: dob, status: "ACTIVE" },
      select: {
        guardians: {
          select: {
            guardian: {
              select: {
                phone: true,
                user: {
                  select: {
                    id: true,
                    name: true,
                    role: true,
                    status: true,
                    securityQuestionOne: true,
                    securityAnswerOneHash: true,
                    securityQuestionTwo: true,
                    securityAnswerTwoHash: true,
                  },
                },
              },
            },
          },
        },
      },
    });
    const normalizeName = (value: string) => value.trim().replace(/\\s+/g, " ").toLocaleLowerCase("en-US");
    const matches = learner?.guardians
      .map(({ guardian }) => guardian)
      .filter((guardian) => guardian.user?.role === "PARENT" &&
        guardian.user.status === "ACTIVE" &&
        normalizeName(guardian.user.name) === normalizeName(parentName) &&
        (guardian.phone || "").replace(/\\D/g, "") === phone) ?? [];
    if (matches.length !== 1 || !matches[0].user) return { error: genericError };
    const account = matches[0].user;
    const questionOne = account.securityQuestionOne ? getParentSecurityQuestionPrompt(account.securityQuestionOne) : null;
    const questionTwo = account.securityQuestionTwo ? getParentSecurityQuestionPrompt(account.securityQuestionTwo) : null;
    if (!questionOne || !questionTwo || !account.securityAnswerOneHash || !account.securityAnswerTwoHash) return { error: genericError };

    const since = new Date(Date.now() - 60 * 60 * 1000);
    const attempts = await prisma.passwordResetToken.count({ where: { userId: account.id, createdAt: { gte: since } } });
    if (attempts >= 5) return { error: genericError };

    const challengeToken = randomBytes(32).toString("hex");
    await prisma.passwordResetToken.create({
      data: { userId: account.id, tokenHash: hashToken(challengeToken), expiresAt: new Date(Date.now() + 10 * 60 * 1000) },
    });
    return { error: null, challengeToken, questionOne, questionTwo };
  } catch (error) {
    console.error("Parent recovery details verification failed:", error);
    return { error: genericError };
  }
}

export async function verifyParentRecoveryAnswersAction(
  _prev: RecoveryAnswersState,
  formData: FormData,
): Promise<RecoveryAnswersState> {
  const challengeToken = String(formData.get("challengeToken") || "");
  const answerOne = normalizeSecurityAnswer(String(formData.get("answerOne") || ""));
  const answerTwo = normalizeSecurityAnswer(String(formData.get("answerTwo") || ""));
  if (!/^[a-f0-9]{64}$/.test(challengeToken) || answerOne.length < 3 || answerTwo.length < 3 || answerOne.length > 100 || answerTwo.length > 100) {
    return { error: genericError };
  }

  try {
    const tokenHash = hashToken(challengeToken);
    const challenge = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, role: true, status: true, securityAnswerOneHash: true, securityAnswerTwoHash: true } } },
    });
    const now = new Date();
    if (!challenge || challenge.usedAt || challenge.expiresAt <= now || challenge.user.role !== "PARENT" || challenge.user.status !== "ACTIVE" ||
      !challenge.user.securityAnswerOneHash || !challenge.user.securityAnswerTwoHash) return { error: genericError };

    const since = new Date(now.getTime() - 60 * 60 * 1000);
    const attempts = await prisma.passwordResetToken.count({ where: { userId: challenge.userId, createdAt: { gte: since } } });
    if (attempts > 5) return { error: genericError };

    const [firstCorrect, secondCorrect] = await Promise.all([
      verifyPassword(answerOne, challenge.user.securityAnswerOneHash),
      verifyPassword(answerTwo, challenge.user.securityAnswerTwoHash),
    ]);
    if (!firstCorrect || !secondCorrect) {
      const failedMarker = hashToken(randomBytes(32).toString("hex"));
      await prisma.$transaction([
        prisma.passwordResetToken.updateMany({ where: { id: challenge.id, usedAt: null }, data: { usedAt: now } }),
        prisma.passwordResetToken.create({ data: { userId: challenge.userId, tokenHash: failedMarker, expiresAt: new Date(now.getTime() + 60 * 60 * 1000), usedAt: now } }),
      ]);
      return { error: genericError };
    }

    const resetToken = randomBytes(32).toString("hex");
    const issued = await prisma.$transaction(async (tx) => {
      const claimed = await tx.passwordResetToken.updateMany({
        where: { id: challenge.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (claimed.count !== 1) return false;
      await tx.passwordResetToken.create({
        data: { userId: challenge.userId, tokenHash: hashToken(resetToken), expiresAt: new Date(now.getTime() + 10 * 60 * 1000) },
      });
      return true;
    });
    if (!issued) return { error: genericError };
    return { error: null, resetToken };
  } catch (error) {
    console.error("Parent recovery answer verification failed:", error);
    return { error: genericError };
  }
}
