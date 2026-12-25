import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { deletePhotoAction } from "./actions";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

export default async function GalleryListPage() {
  await requireAdmin();
  const photos = await prisma.galleryPhoto.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl font-bold text-primary">Gallery Photos</h1>
        <Link href="/admin/gallery/new" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">Upload Photo</Link>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        {photos.map((p) => (
          <div key={p.id} className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white">
            <img src={p.imagePath} alt={p.caption} className="h-40 w-full object-cover" />
            <div className="p-3">
              <p className="break-words text-sm font-medium">{p.caption}</p>
              <div className="mt-2"><ConfirmSubmitButton action={deletePhotoAction} fields={{ id: p.id }} title="Delete this gallery photo?" message="This photo will be permanently removed from the school gallery." confirmLabel="Delete photo" /></div>
            </div>
          </div>
        ))}
        {photos.length === 0 && <p className="text-sm text-gray-500">No photos uploaded yet.</p>}
      </div>
    </div>
  );
}