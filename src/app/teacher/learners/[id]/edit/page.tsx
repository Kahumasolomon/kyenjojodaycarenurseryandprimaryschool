import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import TeacherLearnerForm from "@/components/teacher/TeacherLearnerForm";
import { updateTeacherLearnerAction } from "../../actions";

export const dynamic = "force-dynamic";

export default async function EditTeacherLearnerPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { classTeacherAssignment: true },
  });
  if (!teacher || (!teacher.isHeadTeacher && !teacher.classTeacherAssignment)) redirect("/teacher/learners");

  const learner = await prisma.learnerProfile.findUnique({
    where: { id: params.id },
    select: { id: true, admissionNo: true, firstName: true, middleName: true, lastName: true, classLevel: true, stream: true },
  });
  if (!learner) notFound();

  const canEdit = teacher.isHeadTeacher || (
    teacher.classTeacherAssignment?.classLevel === learner.classLevel &&
    (!teacher.classTeacherAssignment.stream || teacher.classTeacherAssignment.stream === learner.stream)
  );
  if (!canEdit) notFound();

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-8">
      <div><h1 className="font-serif text-2xl font-bold text-primary">Edit Learner Details</h1><p className="text-sm text-gray-600">{learner.firstName} {learner.lastName} · {learner.classLevel} {learner.stream || ""}</p></div>
      <TeacherLearnerForm
        action={updateTeacherLearnerAction}
        classes={[]}
        initialData={learner}
        isEdit
      />
      <p className="text-xs text-gray-500">Only basic names can be edited here. Admission number, class placement, medical details and family records are managed by Admin.</p>
    </main>
  );
}
