import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { updateStaffAction } from "../../actions";
import StaffForm from "@/components/admin/StaffForm";

export default async function EditStaffPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  const staff = await prisma.staffMember.findUnique({ where: { id: params.id } });
  if (!staff) notFound();

  return (
    <div className="mx-auto w-full max-w-2xl min-w-0 px-3 py-5 sm:px-6 sm:py-8">
      <h1 className="mb-4 break-words font-serif text-2xl font-bold text-primary">Edit Profile</h1>
      <StaffForm
        action={updateStaffAction}
        initial={{
          id: staff.id,
          category: staff.category,
          name: staff.name,
          title: staff.title,
          bio: staff.bio ?? "",
          isPlaceholder: staff.isPlaceholder,
          photoPath: staff.photoPath,
        }}
      />
    </div>
  );
}