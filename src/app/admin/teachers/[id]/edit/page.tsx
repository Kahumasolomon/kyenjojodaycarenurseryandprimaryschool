import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { updateTeacherAction } from "../../actions";
import TeacherForm from "@/components/admin/TeacherForm";

export default async function EditTeacherPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  const teacher = await prisma.user.findUnique({
    where: { id: params.id, role: "TEACHER" },
    include: { teacherProfile: true },
  });

  if (!teacher) notFound();

  return (
    <div className="max-w-2xl">
      <h1 className="mb-4 font-serif text-2xl font-bold text-primary">Edit Teacher Account</h1>
      <TeacherForm
        action={updateTeacherAction}
        initial={{
          id: teacher.id,
          name: teacher.name,
          email: teacher.email,
          assignedClass: teacher.teacherProfile?.assignedClass || "",
          assignedStream: teacher.teacherProfile?.assignedStream || "",
        }}
      />
    </div>
  );
}