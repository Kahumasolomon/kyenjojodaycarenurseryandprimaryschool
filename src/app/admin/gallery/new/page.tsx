import { requireAdmin } from "@/lib/session";
import { createPhotoAction } from "../actions";
import GalleryForm from "@/components/admin/GalleryForm";

export default async function NewPhotoPage() {
  await requireAdmin();
  return (
    <div className="mx-auto w-full max-w-2xl px-3 py-4 sm:px-5 sm:py-6">
      <h1 className="mb-4 break-words font-serif text-2xl font-bold text-primary">Upload Photo</h1>
      <GalleryForm action={createPhotoAction} />
    </div>
  );
}