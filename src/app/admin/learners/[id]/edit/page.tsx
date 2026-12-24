import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSchoolStreams } from "@/lib/streams";
import { requireAdmin } from "@/lib/session";
import { updateLearnerAction } from "../../actions";
import LearnerForm from "@/components/admin/LearnerForm";

export default async function EditLearnerPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  
  const streams = await getSchoolStreams();
  const learner = await prisma.learnerProfile.findUnique({ 
    where: { id: params.id } 
  });

  if (!learner) {
    return notFound();
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Edit Learner</h1>
          <p className="text-sm text-gray-500">{learner.firstName} {learner.lastName} ({learner.admissionNo})</p>
        </div>
      </div>
      
      {/* Pass the initialData and isEdit flag to the form */}
      <LearnerForm 
        action={updateLearnerAction} 
        initialData={learner} 
        isEdit={true}
        streams={streams}
      />
    </div>
  );
}