"use client";

import { useMemo, useState } from "react";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { deletePhotoAction, updatePhotoCaptionAction } from "@/app/admin/gallery/actions";

type Photo = { id: string; caption: string; imagePath: string; createdAt: string };

export default function GalleryPhotoManager({ photos }: { photos: Photo[] }) {
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftCaption, setDraftCaption] = useState("");

  const visiblePhotos = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? photos.filter((p) => p.caption.toLowerCase().includes(q)) : photos;
  }, [photos, query]);

  function beginEdit(photo: Photo) {
    setEditingId(photo.id);
    setDraftCaption(photo.caption);
  }

  return (
    <section className="mt-5">
      <div className="mb-4 flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <label className="min-w-0 flex-1">
          <span className="mb-1 block text-xs font-semibold text-gray-600">Find a photo by caption</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search gallery…" className="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
        </label>
        <div className="text-sm text-gray-600" aria-live="polite">Showing <strong className="text-gray-900">{visiblePhotos.length}</strong> of <strong className="text-gray-900">{photos.length}</strong> photos</div>
      </div>

      {visiblePhotos.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePhotos.map((photo) => {
            const imageUrl = `/api/gallery/${encodeURIComponent(photo.id)}`;
            return (
              <article key={photo.id} className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <a href={imageUrl} target="_blank" rel="noreferrer" aria-label={`Open full photo: ${photo.caption}`} className="group relative block bg-gray-100">
                  <img src={imageUrl} alt={photo.caption} loading="lazy" className="h-48 w-full object-cover transition group-hover:scale-[1.02]" />
                  <span className="absolute bottom-2 right-2 rounded-md bg-black/65 px-2 py-1 text-xs font-medium text-white">Open full photo</span>
                </a>
                <div className="space-y-3 p-3 sm:p-4">
                  {editingId === photo.id ? (
                    <form action={updatePhotoCaptionAction} className="space-y-2">
                      <input type="hidden" name="id" value={photo.id} />
                      <label className="block text-xs font-semibold text-gray-600" htmlFor={`caption-${photo.id}`}>Photo caption</label>
                      <input id={`caption-${photo.id}`} name="caption" value={draftCaption} onChange={(e) => setDraftCaption(e.target.value)} maxLength={160} required autoFocus className="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
                      <p className="text-right text-xs text-gray-500">{draftCaption.length}/160</p>
                      <div className="flex flex-wrap gap-2">
                        <button type="submit" disabled={!draftCaption.trim()} className="min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50">Save caption</button>
                        <button type="button" onClick={() => setEditingId(null)} className="min-h-10 rounded-lg border border-gray-300 px-4 text-sm font-semibold text-gray-700">Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div><p className="break-words text-sm font-semibold text-gray-900">{photo.caption}</p><p className="mt-1 text-xs text-gray-500">{new Date(photo.createdAt).toLocaleDateString("en-UG", { day: "numeric", month: "short", year: "numeric" })}</p></div>
                      <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
                        <button type="button" onClick={() => beginEdit(photo)} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-primary/30 px-3 text-sm font-semibold text-primary hover:bg-primary/5 focus:outline-none focus:ring-2 focus:ring-primary/30"><span aria-hidden="true">✎</span> Edit caption</button>
                        <ConfirmSubmitButton action={deletePhotoAction} fields={{ id: photo.id }} title="Remove this photo?" message="This will remove the photo from the public school gallery and delete its stored image file. This cannot be undone." confirmLabel="Yes, delete photo" buttonLabel="Delete" buttonClassName="inline-flex min-h-10 items-center rounded-lg border border-red-200 px-3 text-sm font-semibold text-red-700 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-300" />
                      </div>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-10 text-center">
          <p className="font-semibold text-gray-800">{photos.length ? "No photos match that search." : "Your gallery is empty."}</p>
          <p className="mt-1 text-sm text-gray-500">{photos.length ? "Try another caption or clear the search." : "Upload a photo to start building the school gallery."}</p>
          {query && <button type="button" onClick={() => setQuery("")} className="mt-3 min-h-10 rounded-lg border border-gray-300 px-3 text-sm font-semibold text-gray-700">Clear search</button>}
        </div>
      )}
    </section>
  );
}
