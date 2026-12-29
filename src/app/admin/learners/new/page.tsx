import { requireAdmin } from "@/lib/session";
import { createLearnerAction } from "../actions";
import LearnerForm from "@/components/admin/LearnerForm";
import { getSchoolStreams } from "@/lib/streams";

export default async function NewLearnerPage() {
  await requireAdmin();
  const streams = await getSchoolStreams();

  return (
    <div className="w-full min-w-0 max-w-3xl">
      <h1 className="mb-4 break-words font-serif text-2xl font-bold text-primary">Admit New Learner</h1>
      <LearnerForm
        action={createLearnerAction}
        initialData={{ admissionNo: "" }}
        streams={streams}
      />
    </div>
  );
}
