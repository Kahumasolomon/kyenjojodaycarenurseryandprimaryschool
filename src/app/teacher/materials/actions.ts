"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser, requireAdmin } from "@/lib/session";
import { del, put } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import crypto from "crypto";

export type MaterialState = { error: string | null; success: boolean };

const validClasses = new Set(["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"]);

function validPdf(file: File | null): file is File {
  return !!file && file.size > 0 && file.size <= 10 * 1024 * 1024 &&
    file.type === "application/pdf" && file.name.toLowerCase().endsWith(".pdf");
}

async function saveMaterial(input: {
  teacherId: string;
  classLevel: string;
  subjectId: string;
  title: string;
  description: string;
  file: File;
}) {
  const classSubject = input.subjectId
    ? await prisma.classSubject.findFirst({
        where: { classLevel: input.classLevel, subjectId: input.subjectId },
        include: { subject: { select: { name: true } } },
      })
    : null;

  if (input.subjectId && !classSubject) {
    throw new Error("That subject is not allocated to the selected class.");
  }

  const filename = `learning-materials/${input.teacherId}/${crypto.randomBytes(12).toString("hex")}.pdf`;
  const blob = await put(filename, input.file, {
    access: "public",
    contentType: "application/pdf",
    addRandomSuffix: false,
  });

  await prisma.learningMaterial.create({
    data: {
      title: input.title,
      description: input.description || null,
      fileUrl: blob.url,
      fileType: "PDF",
      classLevel: input.classLevel,
      subject: classSubject?.subject.name || null,
      teacherId: input.teacherId,
    },
  });
}

export async function uploadTeacherMaterialAction(
  _prev: MaterialState,
  formData: FormData
): Promise<MaterialState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return { error: "You are not authorised to upload teaching materials.", success: false };
  }

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { classTeacherAssignment: true, subjectAssignments: true },
  });
  if (!teacher) return { error: "Teacher profile not found.", success: false };

  const classLevel = String(formData.get("classLevel") || "").trim();
  const subjectId = String(formData.get("subjectId") || "").trim();
  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const file = formData.get("file");
  if (!classLevel || !validClasses.has(classLevel) || !title || !(file instanceof File)) {
    return { error: "Choose a class, enter a title and select a PDF.", success: false };
  }
  if (!validPdf(file)) {
    return { error: "Upload a PDF file no larger than 10MB.", success: false };
  }

  const isHeadTeacher = teacher.isHeadTeacher;
  const isClassTeacher = teacher.classTeacherAssignment?.classLevel === classLevel;
  const isSubjectTeacher = !!subjectId && teacher.subjectAssignments.some(
    (item) => item.classLevel === classLevel && item.subjectId === subjectId
  );
  if (!isHeadTeacher && !isClassTeacher && !isSubjectTeacher) {
    return { error: "You can only upload materials for classes or subjects assigned to you.", success: false };
  }

  try {
    await saveMaterial({ teacherId: teacher.id, classLevel, subjectId, title, description, file });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "The PDF could not be uploaded. Please try again.", success: false };
  }

  revalidatePath("/teacher/materials");
  revalidatePath("/parent");
  revalidatePath("/learner");
  revalidatePath(`/admin/teachers/${encodeURIComponent(user.id)}`);
  return { error: null, success: true };
}

export async function uploadMaterialForTeacherAction(
  _prev: MaterialState,
  formData: FormData
): Promise<MaterialState> {
  await requireAdmin();

  const teacherUserId = String(formData.get("teacherUserId") || "").trim();
  const classLevel = String(formData.get("classLevel") || "").trim();
  const subjectId = String(formData.get("subjectId") || "").trim();
  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const file = formData.get("file");

  if (!teacherUserId || !classLevel || !validClasses.has(classLevel) || !title || !(file instanceof File)) {
    return { error: "Choose a class, enter a title and select a PDF.", success: false };
  }
  if (!validPdf(file)) {
    return { error: "Upload a PDF file no larger than 10MB.", success: false };
  }

  const teacher = await prisma.user.findFirst({
    where: { id: teacherUserId, role: "TEACHER" },
    include: { teacherProfile: true },
  });
  if (!teacher?.teacherProfile) return { error: "Teacher profile not found.", success: false };

  try {
    await saveMaterial({ teacherId: teacher.teacherProfile.id, classLevel, subjectId, title, description, file });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "The PDF could not be uploaded. Please try again.", success: false };
  }

  revalidatePath(`/admin/teachers/${encodeURIComponent(teacherUserId)}`);
  revalidatePath("/parent");
  revalidatePath("/learner");
  return { error: null, success: true };
}


/**
 * Teachers may remove only their own uploaded materials.
 * Administrators may remove materials belonging to any teacher.
 */
export async function deleteLearningMaterialAction(materialId: string): Promise<MaterialState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in again.", success: false };

  let allowedTeacherId: string | null = null;
  if (user.role === "TEACHER") {
    const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id } });
    if (!teacher) return { error: "Teacher profile not found.", success: false };
    allowedTeacherId = teacher.id;
  } else if (user.role === "ADMIN") {
    await requireAdmin();
  } else {
    return { error: "You are not authorised to delete learning materials.", success: false };
  }

  const material = await prisma.learningMaterial.findUnique({ where: { id: materialId } });
  if (!material) return { error: "This learning material no longer exists.", success: false };
  if (allowedTeacherId && material.teacherId !== allowedTeacherId) {
    return { error: "You can only delete materials that you uploaded.", success: false };
  }

  try {
    await del(material.fileUrl);
    await prisma.learningMaterial.delete({ where: { id: material.id } });
  } catch (error) {
    return {
      error: error instanceof Error
        ? error.message
        : "The document could not be deleted. Please try again.",
      success: false,
    };
  }

  revalidatePath("/teacher/materials");
  revalidatePath("/admin/teachers");
  revalidatePath("/parent");
  revalidatePath("/learner");
  return { error: null, success: true };
}
