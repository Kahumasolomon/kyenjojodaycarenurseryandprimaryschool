import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { updateTeacherAction } from "../../actions";
import TeacherForm from "@/components/admin/TeacherForm";

export const dynamic = "force-dynamic";

export default async function EditTeacherPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  
  // FIXED: Changed findUnique to findFirst
  const teacher = await prisma.user.findFirst({
    where: { id: params.id, role: "TEACHER" },
    include: { teacherProfile: true },
  });

  if (!teacher) notFound();

  return (
    <div className="mx-auto w-full max-w-2xl min-w-0 px-3 py-5 sm:px-6 sm:py-8">
      <h1 className="mb-4 break-words font-serif text-2xl font-bold text-primary">Edit Teacher Account</h1>
      <TeacherForm
        action={updateTeacherAction}
        initial={{
          id: teacher.id,
          name: teacher.name,
          email: teacher.email,
          assignedClass: teacher.teacherProfile?.assignedClass || "",
          assignedStream: teacher.teacherProfile?.assignedStream || "",
          isHeadTeacher: teacher.teacherProfile?.isHeadTeacher || false,
          country: teacher.country, region: teacher.region, district: teacher.district, county: teacher.county, subcounty: teacher.subcounty, parish: teacher.parish, village: teacher.village,
        }}
      />
    </div>
  );
}