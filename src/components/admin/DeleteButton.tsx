"use client";

export default function DeleteButton({ id }: { id: string }) {
  return (
    <form 
      action={async (formData) => {
        const { deleteLearnerAction } = await import("@/app/admin/learners/actions");
        await deleteLearnerAction(formData);
      }} 
      className="inline"
      onSubmit={(e) => {
        if (!confirm("Are you sure you want to DELETE this learner? This action cannot be undone.")) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="rounded-md bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100 transition">
        Delete
      </button>
    </form>
  );
}