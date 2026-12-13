import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import TeacherLearnerForm from "@/components/teacher/TeacherLearnerForm";
import { createTeacherLearnerAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewTeacherLearnerPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { classTeacherAssignment: true },
  });
  if (!teacher || (!teacher.isHeadTeacher && !teacher.classTeacherAssignment)) redirect("/teacher/learners");

  const classes = teacher.isHeadTeacher
    ? ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"].map((classLevel) => ({ classLevel }))
    : [{ classLevel: teacher.classTeacherAssignment!.classLevel }];

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-8">
      <div><h1 className="font-serif text-2xl font-bold text-primary">Add Learner</h1><p className="text-sm text-gray-600">Add a learner to a class you manage.</p></div>
      <TeacherLearnerForm
        action={createTeacherLearnerAction}
        classes={classes.map((item) => ({ value: item.classLevel, label: item.classLevel }))}
        assignedStream={teacher.classTeacherAssignment?.stream}
      />
      <p className="text-xs text-gray-500">This form records basic admission details only. Admin continues to manage sensitive learner, medical and family records.</p>
    </main>
  );
}
