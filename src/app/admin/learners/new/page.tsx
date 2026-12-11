import { requireAdmin } from "@/lib/session";
import { createLearnerAction } from "../actions";
import LearnerForm from "@/components/admin/LearnerForm";
import { prisma } from "@/lib/db";

export default async function NewLearnerPage() {
  await requireAdmin();

  // Find the most recently created learner to determine the next number
  const lastLearner = await prisma.learnerProfile.findFirst({
    orderBy: { createdAt: "desc" }
  });

  let nextAdmissionNo = "KDC001";

  if (lastLearner && lastLearner.admissionNo) {
    // Extract the numeric part (e.g., KDC045 -> 45)
    const match = lastLearner.admissionNo.match(/\d+$/);
    if (match) {
      const lastNumber = parseInt(match[0], 10);
      const prefix = lastLearner.admissionNo.replace(/\d+$/, '') || "KDC";
      // Increment and pad with zeros (e.g., 46 -> KDC046)
      nextAdmissionNo = `${prefix}${(lastNumber + 1).toString().padStart(3, '0')}`;
    }
  }

  return (
    <div className="max-w-3xl">
      <h1 className="mb-4 font-serif text-2xl font-bold text-primary">Admit New Learner</h1>
      <LearnerForm 
        action={createLearnerAction} 
        initialData={{ admissionNo: nextAdmissionNo }} 
      />
    </div>
  );
}