import { requireAdmin } from "@/lib/session";
import { createPhotoAction } from "../actions";
import GalleryForm from "@/components/admin/GalleryForm";

export default async function NewPhotoPage() {
  await requireAdmin();
  return (
    <div className="max-w-2xl">
      <h1 className="mb-4 font-serif text-2xl font-bold text-primary">Upload Photo</h1>
      <GalleryForm action={createPhotoAction} />
    </div>
  );
}