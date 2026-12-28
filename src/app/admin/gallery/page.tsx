import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import GalleryPhotoManager from "@/components/admin/GalleryPhotoManager";

export default async function GalleryListPage({ searchParams }: { searchParams?: { updated?: string; deleted?: string; error?: string } }) {
  await requireAdmin();
  const photos = await prisma.galleryPhoto.findMany({ orderBy: { createdAt: "desc" } });

  const notice = searchParams?.updated ? "Caption updated successfully." :
    searchParams?.deleted ? "Photo deleted from the gallery and storage." :
    searchParams?.error === "storage" ? "The image could not be removed from storage, so the gallery record was kept. Please try again." :
    searchParams?.error === "caption" ? "Please enter a caption of 1–160 characters." :
    searchParams?.error ? "That photo could not be found or removed. Refresh and try again." : null;

  return (
    <div className="min-w-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Photo Gallery</h1>
          <p className="mt-1 text-sm text-gray-600">Manage the photos visitors see on the school website.</p>
        </div>
        <Link href="/admin/gallery/new" className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark sm:w-auto">+ Upload photo</Link>
      </div>
      {notice && <p role="status" className="mt-4 rounded-lg border border-gray-200 bg-white px-3 py-3 text-sm text-gray-700">{notice}</p>}
      <div className="mt-4 rounded-xl bg-primary/5 p-3 text-sm text-gray-700 sm:p-4">
        <strong>{photos.length} {photos.length === 1 ? "photo" : "photos"}</strong> in the school gallery. New uploads appear on the public gallery and homepage slideshow.
      </div>
      <GalleryPhotoManager photos={photos.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() }))} />
    </div>
  );
}
