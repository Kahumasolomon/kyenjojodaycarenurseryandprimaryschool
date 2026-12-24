"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getSchoolStreams, saveSchoolStreams } from "@/lib/streams";

const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];

function refreshStreams() {
  revalidatePath("/admin/streams");
  revalidatePath("/admin/learners");
  revalidatePath("/admin/teachers");
  revalidatePath("/admin/teachers/[id]/assignments", "page");
  revalidatePath("/teacher");
  revalidatePath("/teacher/learners");
  revalidatePath("/teacher/progressions");
  revalidatePath("/admin/progressions");
  revalidatePath("/reports");
}

export async function createStreamAction(formData: FormData) {
  await requireAdmin();
  const classLevel = String(formData.get("classLevel") || "");
  const name = String(formData.get("name") || "").trim();
  if (!classes.includes(classLevel) || !name || name.length > 40) {
    redirect("/admin/streams?error=" + encodeURIComponent("Choose a valid class and enter a stream name of up to 40 characters."));
  }
  const streams = await getSchoolStreams();
  if (streams.some((item) => item.classLevel === classLevel && item.name.toLowerCase() === name.toLowerCase())) {
    redirect("/admin/streams?error=" + encodeURIComponent("That stream already exists for this class."));
  }
  streams.push({ id: randomUUID(), classLevel, name });
  await saveSchoolStreams(streams);
  refreshStreams();
  redirect("/admin/streams?success=" + encodeURIComponent("Stream created. It is now available in learner and teacher allocation lists."));
}

export async function renameStreamAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  if (!id || !name || name.length > 40) redirect("/admin/streams?error=" + encodeURIComponent("Enter a valid stream name of up to 40 characters."));
  const streams = await getSchoolStreams();
  const current = streams.find((item) => item.id === id);
  if (!current) redirect("/admin/streams?error=" + encodeURIComponent("Stream not found. Refresh the page and try again."));
  if (streams.some((item) => item.id !== id && item.classLevel === current.classLevel && item.name.toLowerCase() === name.toLowerCase())) {
    redirect("/admin/streams?error=" + encodeURIComponent("That stream name already exists in this class."));
  }
  const oldName = current.name;
  await prisma.$transaction(async (tx) => {
    await tx.learnerProfile.updateMany({ where: { classLevel: current.classLevel, stream: oldName }, data: { stream: name } });
    await tx.enrollment.updateMany({ where: { classLevel: current.classLevel, stream: oldName }, data: { stream: name } });
    await tx.classTeacherAssignment.updateMany({ where: { classLevel: current.classLevel, stream: oldName }, data: { stream: name } });
    await tx.teacherProfile.updateMany({ where: { assignedClass: current.classLevel, assignedStream: oldName }, data: { assignedStream: name } });
    await tx.teacherSubjectAssignment.updateMany({ where: { classLevel: current.classLevel, stream: oldName }, data: { stream: name } });
    await tx.subjectAttendanceSession.updateMany({ where: { classLevel: current.classLevel, stream: oldName }, data: { stream: name } });
    await tx.exam.updateMany({ where: { classLevel: current.classLevel, stream: oldName }, data: { stream: name } });
    await tx.classTermResultSubmission.updateMany({ where: { classLevel: current.classLevel, stream: oldName }, data: { stream: name } });
    await tx.reportCardRecord.updateMany({ where: { classLevel: current.classLevel, stream: oldName }, data: { stream: name } });
    await tx.learnerProgression.updateMany({ where: { sourceClassLevel: current.classLevel, sourceStream: oldName }, data: { sourceStream: name } });
    await tx.learnerProgression.updateMany({ where: { proposedClassLevel: current.classLevel, proposedStream: oldName }, data: { proposedStream: name } });
    await tx.learnerProgression.updateMany({ where: { finalClassLevel: current.classLevel, finalStream: oldName }, data: { finalStream: name } });
    await tx.learnerPlacementCorrection.updateMany({ where: { sourceClassLevel: current.classLevel, sourceStream: oldName }, data: { sourceStream: name } });
    await tx.learnerPlacementCorrection.updateMany({ where: { correctedClassLevel: current.classLevel, correctedStream: oldName }, data: { correctedStream: name } });
    const next = streams.map((item) => item.id === id ? { ...item, name } : item);
    await tx.schoolSetting.upsert({
      where: { key: "school_streams" },
      create: { key: "school_streams", value: JSON.stringify(next) },
      update: { value: JSON.stringify(next) },
    });
  });
  refreshStreams();
  redirect("/admin/streams?success=" + encodeURIComponent(oldName === name ? "No name change was needed." : "Stream renamed and linked learner, class, teacher, attendance and report records were updated."));
}

export async function deleteStreamAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const streams = await getSchoolStreams();
  const current = streams.find((item) => item.id === id);
  if (!current) redirect("/admin/streams?error=" + encodeURIComponent("Stream not found. Refresh the page and try again."));
  const { classLevel, name } = current;
  const [learners, enrollments, classTeachers, legacyTeacherProfiles, subjectTeachers, sessions, exams, submissions, reports, progressions, corrections] = await Promise.all([
    prisma.learnerProfile.count({ where: { classLevel, stream: name } }),
    prisma.enrollment.count({ where: { classLevel, stream: name } }),
    prisma.classTeacherAssignment.count({ where: { classLevel, stream: name } }),
    prisma.teacherProfile.count({ where: { assignedClass: classLevel, assignedStream: name } }),
    prisma.teacherSubjectAssignment.count({ where: { classLevel, stream: name } }),
    prisma.subjectAttendanceSession.count({ where: { classLevel, stream: name } }),
    prisma.exam.count({ where: { classLevel, stream: name } }),
    prisma.classTermResultSubmission.count({ where: { classLevel, stream: name } }),
    prisma.reportCardRecord.count({ where: { classLevel, stream: name } }),
    prisma.learnerProgression.count({ where: { OR: [{ sourceClassLevel: classLevel, sourceStream: name }, { proposedClassLevel: classLevel, proposedStream: name }, { finalClassLevel: classLevel, finalStream: name }] } }),
    prisma.learnerPlacementCorrection.count({ where: { OR: [{ sourceClassLevel: classLevel, sourceStream: name }, { correctedClassLevel: classLevel, correctedStream: name }] } }),
  ]);
  const used = learners + enrollments + classTeachers + legacyTeacherProfiles + subjectTeachers + sessions + exams + submissions + reports + progressions + corrections;
  if (used > 0) redirect("/admin/streams?error=" + encodeURIComponent("This stream is still linked to school records. Reassign those learners and responsibilities first; deletion is blocked to protect history."));
  await saveSchoolStreams(streams.filter((item) => item.id !== id));
  refreshStreams();
  redirect("/admin/streams?success=" + encodeURIComponent("Stream deleted."));
}
