import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { deletePhotoAction } from "./actions";

export default async function GalleryListPage() {
  await requireAdmin();
  const photos = await prisma.galleryPhoto.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold text-primary">Gallery Photos</h1>
        <Link href="/admin/gallery/new" className="rounded bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-dark">Upload Photo</Link>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        {photos.map((p) => (
          <div key={p.id} className="rounded border border-gray-200 bg-white overflow-hidden">
            <img src={p.imagePath} alt={p.caption} className="h-40 w-full object-cover" />
            <div className="p-3">
              <p className="text-sm font-medium">{p.caption}</p>
              <form action={deletePhotoAction} className="mt-2">
                <input type="hidden" name="id" value={p.id} />
                <button type="submit" className="text-xs text-red-600 underline">Delete</button>
              </form>
            </div>
          </div>
        ))}
        {photos.length === 0 && <p className="text-sm text-gray-500">No photos uploaded yet.</p>}
      </div>
    </div>
  );
}