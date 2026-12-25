import { requireAdmin } from "@/lib/session";
import { createLearnerAction } from "../actions";
import LearnerForm from "@/components/admin/LearnerForm";
import { prisma } from "@/lib/db";
import { getSchoolStreams } from "@/lib/streams";

export default async function NewLearnerPage() {
  await requireAdmin();

  const streams = await getSchoolStreams();

  // Find the most recently admitted learner to determine the next number
  const lastLearner = await prisma.learnerProfile.findFirst({
    orderBy: { admissionDate: "desc" }
  });

  let nextAdmissionNo = "KDC001";

  if (lastLearner && lastLearner.admissionNo) {
    const match = lastLearner.admissionNo.match(/\d+$/);
    if (match) {
      const lastNumber = parseInt(match[0], 10);
      const prefix = lastLearner.admissionNo.replace(/\d+$/, '') || "KDC";
      nextAdmissionNo = `${prefix}${(lastNumber + 1).toString().padStart(3, '0')}`;
    }
  }

  return (
    <div className="w-full min-w-0 max-w-3xl">
      <h1 className="mb-4 break-words font-serif text-2xl font-bold text-primary">Admit New Learner</h1>
      <LearnerForm 
        action={createLearnerAction} 
        initialData={{ admissionNo: nextAdmissionNo }}
        streams={streams}
      />
    </div>
  );
}