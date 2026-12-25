import { randomUUID } from "crypto";
import { prisma } from "@/lib/db";

export type SchoolStream = {
  id: string;
  classLevel: string;
  name: string;
};

const SETTING_KEY = "school_streams";

export async function getSchoolStreams(): Promise<SchoolStream[]> {
  const setting = await prisma.schoolSetting.findUnique({ where: { key: SETTING_KEY } });
  if (setting?.value) {
    try {
      const parsed = JSON.parse(setting.value);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is SchoolStream =>
          item && typeof item.id === "string" &&
          typeof item.classLevel === "string" &&
          typeof item.name === "string"
        ).sort((a, b) => a.classLevel.localeCompare(b.classLevel) || a.name.localeCompare(b.name));
      }
    } catch {
      // Rebuild the registry from existing school records if the setting is invalid.
    }
  }

  // First-time setup: import stream names already recorded during admission and
  // in historical class, teacher, attendance and report workflows.
  const [
    learners, enrollments, classTeachers, subjectTeachers, subjectSessions,
    exams, submissions, reports, teacherProfiles, progressions, corrections,
  ] = await Promise.all([
    prisma.learnerProfile.findMany({ where: { stream: { not: null } }, select: { classLevel: true, stream: true } }),
    prisma.enrollment.findMany({ where: { stream: { not: null } }, select: { classLevel: true, stream: true } }),
    prisma.classTeacherAssignment.findMany({ where: { stream: { not: "" } }, select: { classLevel: true, stream: true } }),
    prisma.teacherSubjectAssignment.findMany({ where: { stream: { not: "" } }, select: { classLevel: true, stream: true } }),
    prisma.subjectAttendanceSession.findMany({ where: { stream: { not: "" } }, select: { classLevel: true, stream: true } }),
    prisma.exam.findMany({ where: { classLevel: { not: null }, stream: { not: "" } }, select: { classLevel: true, stream: true } }),
    prisma.classTermResultSubmission.findMany({ where: { stream: { not: "" } }, select: { classLevel: true, stream: true } }),
    prisma.reportCardRecord.findMany({ where: { stream: { not: null } }, select: { classLevel: true, stream: true } }),
    prisma.teacherProfile.findMany({ where: { assignedClass: { not: null }, assignedStream: { not: null } }, select: { assignedClass: true, assignedStream: true } }),
    prisma.learnerProgression.findMany({ select: { sourceClassLevel: true, sourceStream: true, proposedClassLevel: true, proposedStream: true, finalClassLevel: true, finalStream: true } }),
    prisma.learnerPlacementCorrection.findMany({ select: { sourceClassLevel: true, sourceStream: true, correctedClassLevel: true, correctedStream: true } }),
  ]);

  const candidates: { classLevel: string | null; stream: string | null }[] = [
    ...learners, ...enrollments, ...classTeachers, ...subjectTeachers,
    ...subjectSessions, ...exams, ...submissions, ...reports,
    ...teacherProfiles.map((item) => ({ classLevel: item.assignedClass, stream: item.assignedStream })),
    ...progressions.flatMap((item) => [
      { classLevel: item.sourceClassLevel, stream: item.sourceStream },
      { classLevel: item.proposedClassLevel, stream: item.proposedStream },
      { classLevel: item.finalClassLevel, stream: item.finalStream },
    ]),
    ...corrections.flatMap((item) => [
      { classLevel: item.sourceClassLevel, stream: item.sourceStream },
      { classLevel: item.correctedClassLevel, stream: item.correctedStream },
    ]),
  ];
  const unique = new Map<string, SchoolStream>();
  for (const item of candidates) {
    const classLevel = String(item.classLevel || "").trim();
    const name = String(item.stream || "").trim();
    if (!classLevel || !name) continue;
    const key = classLevel.toLowerCase() + "::" + name.toLowerCase();
    if (!unique.has(key)) unique.set(key, { id: randomUUID(), classLevel, name });
  }
  const seeded = Array.from(unique.values()).sort((a, b) => a.classLevel.localeCompare(b.classLevel) || a.name.localeCompare(b.name));
  if (seeded.length) await saveSchoolStreams(seeded);
  return seeded;
}

export async function saveSchoolStreams(streams: SchoolStream[]) {
  await prisma.schoolSetting.upsert({
    where: { key: SETTING_KEY },
    create: { key: SETTING_KEY, value: JSON.stringify(streams) },
    update: { value: JSON.stringify(streams) },
  });
}

export async function isConfiguredStream(classLevel: string, streamName: string) {
  if (!streamName) return true;
  const streams = await getSchoolStreams();
  return streams.some((stream) => stream.classLevel === classLevel && stream.name === streamName);
}
